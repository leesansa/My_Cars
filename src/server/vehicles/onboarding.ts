// 온보딩 저장: 차량 + 계기판 실측 + (선택) 최근 정비 기록을 한 트랜잭션으로 (설계 4.1 나 · 다 · 사)
import { and, eq, isNull, or, sql } from 'drizzle-orm'
import type { IsoDate } from '@/lib/domain/types'
import { type FieldErrors, parseOnboarding } from '@/lib/validation/onboarding'
import type { Db } from '@/server/db/client'
import { maintenanceRecords, maintenanceRules, odometerReadings, users, vehicleModels, vehicles } from '@/server/db/schema'

export type OnboardingResult =
  | { ok: true; vehicleId: string }
  | { ok: false; reason: 'INVALID'; fieldErrors: FieldErrors }
  | { ok: false; reason: 'ALREADY_REGISTERED' }

export async function createVehicleFromOnboarding(db: Db, userId: string, input: unknown, today: IsoDate): Promise<OnboardingResult> {
  const parsed = parseOnboarding(input, today)
  if (!parsed.ok) return { ok: false, reason: 'INVALID', fieldErrors: parsed.fieldErrors }
  const v = parsed.data

  // DB 를 봐야 하는 조건: 고른 차종의 연료 · 생산 연식, 연료에 해당하는 정비 항목
  const fieldErrors: FieldErrors = {}
  if (v.vehicleModelId) {
    const [model] = await db.select().from(vehicleModels).where(eq(vehicleModels.id, v.vehicleModelId))
    if (!model) fieldErrors.vehicleModelId = '차종을 다시 골라 주세요'
    else {
      if (!model.fuelTypes.includes(v.fuelType)) fieldErrors.fuelType = '이 차종에는 없는 연료예요'
      if (v.modelYear < model.yearFrom || v.modelYear > (model.yearTo ?? Number(today.slice(0, 4)) + 1)) {
        fieldErrors.modelYear = '이 차종의 생산 연식이 아니에요'
      }
    }
  }
  const rules = await db
    .select({ itemCode: maintenanceRules.itemCode })
    .from(maintenanceRules)
    .where(and(eq(maintenanceRules.fuelType, v.fuelType), or(isNull(maintenanceRules.vehicleModelId), v.vehicleModelId ? eq(maintenanceRules.vehicleModelId, v.vehicleModelId) : undefined)))
  const applicable = new Set(rules.map((r) => r.itemCode))
  v.records.forEach((r, i) => {
    if (!applicable.has(r.itemCode)) fieldErrors[`records.${i}.itemCode`] = '이 연료에는 해당하지 않는 항목이에요'
  })
  if (Object.keys(fieldErrors).length) return { ok: false, reason: 'INVALID', fieldErrors }

  return db.transaction(async (tx) => {
    // 같은 사용자의 동시 제출(두 번 클릭)을 줄 세운다: 사용자 행을 잠근 뒤 기존 차량을 확인
    await tx.execute(sql`select 1 from ${users} where ${users.id} = ${userId} for update`)
    const [existing] = await tx.select({ id: vehicles.id }).from(vehicles).where(eq(vehicles.userId, userId)).limit(1)
    if (existing) return { ok: false, reason: 'ALREADY_REGISTERED' } as const

    const [vehicle] = await tx
      .insert(vehicles)
      .values({
        userId,
        vehicleModelId: v.vehicleModelId,
        customModelName: v.customModelName,
        modelYear: v.modelYear,
        fuelType: v.fuelType,
        nickname: v.nickname,
        dailyKm: v.dailyKm,
      })
      .returning({ id: vehicles.id })
    await tx.insert(odometerReadings).values({ vehicleId: vehicle.id, date: v.odometerDate, km: v.odometerKm, source: 'ONBOARDING' })
    if (v.records.length) {
      // 기억에 의존한 월 단위 근사값이라 그 달 1일로 두고, 실측으로 만들지 않는다
      await tx.insert(maintenanceRecords).values(
        v.records.map((r) => ({ vehicleId: vehicle.id, itemCode: r.itemCode, date: `${r.month}-01`, km: r.km, source: 'ONBOARDING' as const })),
      )
    }
    return { ok: true, vehicleId: vehicle.id } as const
  })
}
