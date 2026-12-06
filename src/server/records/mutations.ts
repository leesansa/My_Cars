// 정비 기록 저장 · 수정 · 삭제 (설계 4.1 사). 정비 완료는 입력 주행거리를 실측(MAINTENANCE)으로도 남기고 기록과 연결한다.
// 실측 순서(checkNewReading)에 어긋나면 기록만 저장. 남의 기록은 없는 것과 같게 NOT_FOUND
import { and, eq, ne } from 'drizzle-orm'
import { checkNewReading } from '@/lib/domain/odometer'
import { applicableRules } from '@/lib/domain/rules'
import type { IsoDate } from '@/lib/domain/types'
import { savesReading } from '@/lib/records/notice'
import { parseRecord } from '@/lib/records/schema'
import type { FieldErrors } from '@/lib/validation/fields'
import type { Db } from '@/server/db/client'
import { maintenanceRecords, maintenanceRules, odometerReadings, vehicles } from '@/server/db/schema'
import { getUserVehicle } from '@/server/vehicles/queries'

type Invalid = { ok: false; reason: 'INVALID'; fieldErrors: FieldErrors }
type NotFound = { ok: false; reason: 'NOT_FOUND' }
const NOT_FOUND: NotFound = { ok: false, reason: 'NOT_FOUND' }

/** 차의 실측 (exceptId 는 빼고) */
const readingsOf = (db: Db, vehicleId: string, exceptId?: string) =>
  db.select({ id: odometerReadings.id, date: odometerReadings.date, km: odometerReadings.km }).from(odometerReadings)
    .where(exceptId ? and(eq(odometerReadings.vehicleId, vehicleId), ne(odometerReadings.id, exceptId)) : eq(odometerReadings.vehicleId, vehicleId))

/** 이 사용자 차의 기록 (남의 것이면 null) */
async function ownedRecord(db: Db, userId: string, recordId: string) {
  const [row] = await db
    .select({ record: maintenanceRecords })
    .from(maintenanceRecords)
    .innerJoin(vehicles, eq(vehicles.id, maintenanceRecords.vehicleId))
    .where(and(eq(maintenanceRecords.id, recordId), eq(vehicles.userId, userId)))
  return row?.record ?? null
}

export async function addMaintenanceRecord(db: Db, userId: string, itemCode: string, input: unknown, today: IsoDate): Promise<{ ok: true; readingSaved: boolean } | Invalid | NotFound> {
  const vehicle = await getUserVehicle(db, userId)
  if (!vehicle) return NOT_FOUND
  const rules = await db.select().from(maintenanceRules).where(eq(maintenanceRules.fuelType, vehicle.fuelType))
  if (!applicableRules(rules, vehicle.fuelType, vehicle.vehicleModelId).some((r) => r.itemCode === itemCode)) return NOT_FOUND
  const parsed = parseRecord(input, today)
  if (!parsed.ok) return { ok: false, reason: 'INVALID', fieldErrors: parsed.fieldErrors }
  const v = parsed.data

  return db.transaction(async (tx) => {
    const readingSaved = savesReading(await readingsOf(tx, vehicle.id), v, today)
    const [reading] = readingSaved
      ? await tx.insert(odometerReadings).values({ vehicleId: vehicle.id, date: v.date, km: v.km, source: 'MAINTENANCE' }).returning({ id: odometerReadings.id })
      : [null]
    await tx.insert(maintenanceRecords).values({ vehicleId: vehicle.id, itemCode, ...v, odometerReadingId: reading?.id ?? null, source: 'MANUAL' })
    return { ok: true, readingSaved } as const
  })
}

export async function updateMaintenanceRecord(db: Db, userId: string, recordId: string, input: unknown, today: IsoDate): Promise<{ ok: true; readingRemoved: boolean } | Invalid | NotFound> {
  const record = await ownedRecord(db, userId, recordId)
  if (!record) return NOT_FOUND
  const parsed = parseRecord(input, today)
  if (!parsed.ok) return { ok: false, reason: 'INVALID', fieldErrors: parsed.fieldErrors }
  const v = parsed.data

  return db.transaction(async (tx) => {
    let readingKept = false
    if (record.odometerReadingId) {
      // 연결된 실측을 뺀 나머지 실측과 순서가 맞으면 같이 고치고, 아니면 연결을 풀고 지운다(원래 기록 값으로 만든 실측이라)
      const others = await readingsOf(tx, record.vehicleId, record.odometerReadingId)
      readingKept = v.date <= today && checkNewReading(others, v) === 'OK'
      if (readingKept) await tx.update(odometerReadings).set({ date: v.date, km: v.km }).where(eq(odometerReadings.id, record.odometerReadingId))
    }
    await tx.update(maintenanceRecords).set({ ...v, odometerReadingId: readingKept ? record.odometerReadingId : null }).where(eq(maintenanceRecords.id, record.id))
    if (record.odometerReadingId && !readingKept) await tx.delete(odometerReadings).where(eq(odometerReadings.id, record.odometerReadingId))
    return { ok: true, readingRemoved: Boolean(record.odometerReadingId) && !readingKept } as const
  })
}

export async function deleteMaintenanceRecord(db: Db, userId: string, recordId: string): Promise<{ ok: true } | NotFound> {
  const record = await ownedRecord(db, userId, recordId)
  if (!record) return NOT_FOUND
  await db.transaction(async (tx) => {
    await tx.delete(maintenanceRecords).where(eq(maintenanceRecords.id, record.id))
    if (record.odometerReadingId) await tx.delete(odometerReadings).where(eq(odometerReadings.id, record.odometerReadingId))
  })
  return { ok: true }
}
