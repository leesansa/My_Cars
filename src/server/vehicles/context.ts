// 내 차 계산에 필요한 것을 한 번에 읽는다 (대시보드 · 항목 상세 · 일일 알림 공용).
// 모두 이 사용자의 차(vehicle.id) 또는 공용 참조 데이터로만 읽는다
import { eq } from 'drizzle-orm'
import { estimateOdometer } from '@/lib/domain/odometer'
import { applicableRules, evaluateVehicle } from '@/lib/domain/rules'
import type { IsoDate } from '@/lib/domain/types'
import type { Db } from '@/server/db/client'
import { maintenanceItems, maintenanceRecords, maintenanceRules, odometerReadings } from '@/server/db/schema'
import { getVehicleSummary } from './queries'

/** 모든 차가 같이 쓰는 참조 데이터(규칙 · 항목). 일일 작업은 한 번만 읽어 차마다 넘긴다 */
export async function loadReferenceData(db: Db) {
  const [rules, items] = await Promise.all([db.select().from(maintenanceRules), db.select().from(maintenanceItems)])
  return { rules, items }
}

export type ReferenceData = Awaited<ReturnType<typeof loadReferenceData>>

export async function loadVehicleContext(db: Db, userId: string, reference?: ReferenceData) {
  const summary = await getVehicleSummary(db, userId)
  if (!summary) return null
  const { vehicle } = summary
  const [readings, records, ref] = await Promise.all([
    db.select({ id: odometerReadings.id, date: odometerReadings.date, km: odometerReadings.km, source: odometerReadings.source }).from(odometerReadings).where(eq(odometerReadings.vehicleId, vehicle.id)),
    db.select().from(maintenanceRecords).where(eq(maintenanceRecords.vehicleId, vehicle.id)),
    reference ?? loadReferenceData(db),
  ])
  const rules = ref.rules.filter((r) => r.fuelType === vehicle.fuelType)
  const items = ref.items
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
