// 내 차 계산에 필요한 것을 한 번에 읽는다 (대시보드 · 항목 상세 · 기록 타임라인 공용).
// 모두 이 사용자의 차(vehicle.id) 또는 공용 참조 데이터로만 읽는다
import { eq } from 'drizzle-orm'
import { estimateOdometer } from '@/lib/domain/odometer'
import { applicableRules, evaluateVehicle } from '@/lib/domain/rules'
import type { IsoDate } from '@/lib/domain/types'
import { FUEL_LABELS } from '@/lib/format'
import type { Db } from '@/server/db/client'
import { calibrationDismissals, maintenanceItems, maintenanceRecords, maintenanceRules, odometerReadings, vehicleModels } from '@/server/db/schema'
import { getUserVehicle } from './queries'

export async function loadVehicleContext(db: Db, userId: string) {
  const vehicle = await getUserVehicle(db, userId)
  if (!vehicle) return null
  const [model, readings, records, rules, items, dismissal] = await Promise.all([
    vehicle.vehicleModelId ? db.select().from(vehicleModels).where(eq(vehicleModels.id, vehicle.vehicleModelId)).then((r) => r[0] ?? null) : null,
    db.select({ id: odometerReadings.id, date: odometerReadings.date, km: odometerReadings.km, source: odometerReadings.source }).from(odometerReadings).where(eq(odometerReadings.vehicleId, vehicle.id)),
    db.select().from(maintenanceRecords).where(eq(maintenanceRecords.vehicleId, vehicle.id)),
    db.select().from(maintenanceRules).where(eq(maintenanceRules.fuelType, vehicle.fuelType)),
    db.select().from(maintenanceItems),
    db.select().from(calibrationDismissals).where(eq(calibrationDismissals.vehicleId, vehicle.id)).then((r) => r[0] ?? null),
  ])
  const applicable = applicableRules(rules, vehicle.fuelType, vehicle.vehicleModelId)
  const itemByCode = new Map(items.map((i) => [i.code, i]))

  return {
    vehicle, model, readings, records, rules, applicable, itemByCode, dismissal,
    /** '내 아반떼 · CN7 · 2021 · 가솔린' 의 앞(제목)과 뒤(부제) */
    title: vehicle.nickname ?? model?.name ?? vehicle.customModelName ?? '내 차',
    subtitle: [model?.generation, vehicle.modelYear, FUEL_LABELS[vehicle.fuelType]].filter(Boolean).join(' · '),
    evaluate: (today: IsoDate) => evaluateVehicle(
      { modelYear: vehicle.modelYear, fuelType: vehicle.fuelType, vehicleModelId: vehicle.vehicleModelId, dailyKm: vehicle.dailyKm, readings, records },
      rules, today,
    ),
    estimate: (today: IsoDate) => estimateOdometer(readings, vehicle.dailyKm, today),
  }
}

export type VehicleContext = NonNullable<Awaited<ReturnType<typeof loadVehicleContext>>>
