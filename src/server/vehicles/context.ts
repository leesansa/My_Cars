// 내 차 계산에 필요한 것을 한 번에 읽는다 (대시보드 · 항목 상세 · 일일 알림 공용).
// 모두 이 사용자의 차(vehicle.id) 또는 공용 참조 데이터로만 읽는다
import { eq } from 'drizzle-orm'
import { estimateOdometer } from '@/lib/domain/odometer'
import { applicableRules, evaluateVehicle } from '@/lib/domain/rules'
import type { IsoDate } from '@/lib/domain/types'
import type { Db } from '@/server/db/client'
import { maintenanceItems, maintenanceRecords, maintenanceRules, odometerReadings } from '@/server/db/schema'
import { getVehicleSummary } from './queries'

export async function loadVehicleContext(db: Db, userId: string) {
  const summary = await getVehicleSummary(db, userId)
  if (!summary) return null
  const { vehicle } = summary
  const [readings, records, rules, items] = await Promise.all([
    db.select({ id: odometerReadings.id, date: odometerReadings.date, km: odometerReadings.km, source: odometerReadings.source }).from(odometerReadings).where(eq(odometerReadings.vehicleId, vehicle.id)),
    db.select().from(maintenanceRecords).where(eq(maintenanceRecords.vehicleId, vehicle.id)),
    db.select().from(maintenanceRules).where(eq(maintenanceRules.fuelType, vehicle.fuelType)),
    db.select().from(maintenanceItems),
  ])
  const applicable = applicableRules(rules, vehicle.fuelType, vehicle.vehicleModelId)
  const itemByCode = new Map(items.map((i) => [i.code, i]))

  return {
    ...summary, readings, records, applicable, itemByCode,
    evaluate: (today: IsoDate) => evaluateVehicle(
      { modelYear: vehicle.modelYear, fuelType: vehicle.fuelType, vehicleModelId: vehicle.vehicleModelId, dailyKm: vehicle.dailyKm, readings, records },
      rules, today,
    ),
    estimate: (today: IsoDate) => estimateOdometer(readings, vehicle.dailyKm, today),
  }
}
