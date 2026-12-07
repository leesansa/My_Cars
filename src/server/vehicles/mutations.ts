// 차량 변경: 계기판 실측 추가(설계 4.1 라 · 아), 일 평균 보정(7.6), 차량 · 주행 습관 수정. 모두 이 사용자의 차만
import { eq } from 'drizzle-orm'
import { calibrationSuggestion } from '@/lib/domain/calibration'
import { checkNewReading, isValidDailyKm, latestReading } from '@/lib/domain/odometer'
import type { FuelType, IsoDate } from '@/lib/domain/types'
import { parseReading } from '@/lib/records/schema'
import type { FieldErrors } from '@/lib/validation/fields'
import { parseVehicleEdit } from '@/lib/vehicles/schema'
import type { Db } from '@/server/db/client'
import { calibrationDismissals, odometerReadings, vehicleModels, vehicles } from '@/server/db/schema'
import { getUserVehicle } from './queries'

type Invalid = { ok: false; reason: 'INVALID'; fieldErrors: FieldErrors }
type NotFound = { ok: false; reason: 'NOT_FOUND' }
const NOT_FOUND: NotFound = { ok: false, reason: 'NOT_FOUND' }
const NO_SUGGESTION = { ok: false, reason: 'NO_SUGGESTION' } as const

/** 고른 차종의 연료 · 생산 연식 확인 (온보딩 · 차량 수정 공용). 문제 없으면 빈 객체 */
export async function checkVehicleModel(db: Db, v: { vehicleModelId: string | null; fuelType: FuelType; modelYear: number }, today: IsoDate): Promise<FieldErrors> {
  if (!v.vehicleModelId) return {}
  const [model] = await db.select().from(vehicleModels).where(eq(vehicleModels.id, v.vehicleModelId))
  if (!model) return { vehicleModelId: '차종을 다시 골라 주세요' }
  const errors: FieldErrors = {}
  if (!model.fuelTypes.includes(v.fuelType)) errors.fuelType = '이 차종에는 없는 연료예요'
  if (v.modelYear < model.yearFrom || v.modelYear > (model.yearTo ?? Number(today.slice(0, 4)) + 1)) errors.modelYear = '이 차종의 생산 연식이 아니에요'
  return errors
}

const readingsOf = (db: Db, vehicleId: string) =>
  db.select({ id: odometerReadings.id, date: odometerReadings.date, km: odometerReadings.km }).from(odometerReadings).where(eq(odometerReadings.vehicleId, vehicleId))

/** 계기판 값 업데이트. 앞뒤 실측과 순서가 맞지 않으면(계기판 오입력) 거부 */
export async function addOdometerReading(db: Db, userId: string, input: unknown, today: IsoDate): Promise<{ ok: true } | Invalid | NotFound> {
  const vehicle = await getUserVehicle(db, userId)
  if (!vehicle) return NOT_FOUND
  const parsed = parseReading(input, today)
  if (!parsed.ok) return { ok: false, reason: 'INVALID', fieldErrors: parsed.fieldErrors }
  if (checkNewReading(await readingsOf(db, vehicle.id), parsed.data) === 'DECREASING') {
    return { ok: false, reason: 'INVALID', fieldErrors: { km: '이전 기록과 맞지 않아요: 앞 실측보다 작거나 뒤 실측보다 클 수 없어요' } }
  }
  await db.insert(odometerReadings).values({ vehicleId: vehicle.id, ...parsed.data, source: 'MANUAL' })
  return { ok: true }
}

/** 지금 보정 제안 (없으면 null). 화면이 보낸 숫자를 쓰지 않고 늘 서버에서 다시 계산한다 */
async function currentSuggestion(db: Db, userId: string) {
  const vehicle = await getUserVehicle(db, userId)
  if (!vehicle) return null
  const [readings, [dismissal]] = await Promise.all([
    readingsOf(db, vehicle.id),
    db.select().from(calibrationDismissals).where(eq(calibrationDismissals.vehicleId, vehicle.id)),
  ])
  const suggestion = calibrationSuggestion(readings, vehicle.dailyKm, dismissal?.dismissedAtReadingId ?? null)
  return suggestion && { vehicle, readings, suggestion }
}

export async function applyCalibration(db: Db, userId: string): Promise<{ ok: true; dailyKm: number } | typeof NO_SUGGESTION> {
  const current = await currentSuggestion(db, userId)
  if (!current || !isValidDailyKm(current.suggestion.actualDailyKm)) return NO_SUGGESTION
  const dailyKm = current.suggestion.actualDailyKm
  await db.update(vehicles).set({ dailyKm, updatedAt: new Date().toISOString() }).where(eq(vehicles.id, current.vehicle.id))
  return { ok: true, dailyKm }
}

/** "그대로 두기": 다음 실측이 생길 때까지 제안을 띄우지 않는다 (최신 실측 id 를 기억) */
export async function dismissCalibration(db: Db, userId: string): Promise<{ ok: true } | typeof NO_SUGGESTION> {
  const current = await currentSuggestion(db, userId)
  if (!current) return NO_SUGGESTION
  const latestId = latestReading(current.readings)!.id
  await db.insert(calibrationDismissals).values({ vehicleId: current.vehicle.id, dismissedAtReadingId: latestId })
    .onConflictDoUpdate({ target: calibrationDismissals.vehicleId, set: { dismissedAtReadingId: latestId } })
  return { ok: true }
}

/** 설정의 차량 · 주행 습관 수정. 연료가 바뀌어도 기존 정비 기록은 지우지 않는다(대시보드에서 빠질 뿐) */
export async function updateVehicle(db: Db, userId: string, input: unknown, today: IsoDate): Promise<{ ok: true } | Invalid | NotFound> {
  const vehicle = await getUserVehicle(db, userId)
  if (!vehicle) return NOT_FOUND
  const parsed = parseVehicleEdit(input, today)
  if (!parsed.ok) return { ok: false, reason: 'INVALID', fieldErrors: parsed.fieldErrors }
  const modelErrors = await checkVehicleModel(db, parsed.data, today)
  if (Object.keys(modelErrors).length) return { ok: false, reason: 'INVALID', fieldErrors: modelErrors }
  await db.update(vehicles).set({ ...parsed.data, updatedAt: new Date().toISOString() }).where(eq(vehicles.id, vehicle.id))
  return { ok: true }
}
