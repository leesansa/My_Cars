// 대시보드 데이터: 내 차 + 실측 + 기록 + 규칙 → 규칙 엔진 → 화면 문구 (설계 기능 라 · 마 · 바)
import { eq } from 'drizzle-orm'
import { toItemView } from '@/lib/dashboard/view'
import { estimateOdometer, latestReading, monthlyFromDaily } from '@/lib/domain/odometer'
import { applicableRules, evaluateVehicle } from '@/lib/domain/rules'
import type { IsoDate, ItemStatus } from '@/lib/domain/types'
import { FUEL_LABELS } from '@/lib/format'
import type { DashboardData } from '@/types'
import type { Db } from '@/server/db/client'
import { maintenanceItems, maintenanceRecords, maintenanceRules, odometerReadings, vehicleModels } from '@/server/db/schema'
import { getUserVehicle } from '@/server/vehicles/queries'

const SEVERITY: Record<ItemStatus, number> = { OVERDUE: 0, DUE_SOON: 1, OK: 2, UNKNOWN: 3 }

export async function getDashboard(db: Db, userId: string, today: IsoDate): Promise<DashboardData | null> {
  const vehicle = await getUserVehicle(db, userId)
  if (!vehicle) return null

  // 모두 이 사용자의 차(vehicle.id) 또는 공용 참조 데이터로만 읽는다
  const [model, readings, records, rules, items] = await Promise.all([
    vehicle.vehicleModelId ? db.select().from(vehicleModels).where(eq(vehicleModels.id, vehicle.vehicleModelId)).then((r) => r[0] ?? null) : null,
    db.select({ id: odometerReadings.id, date: odometerReadings.date, km: odometerReadings.km }).from(odometerReadings).where(eq(odometerReadings.vehicleId, vehicle.id)),
    db.select({ id: maintenanceRecords.id, itemCode: maintenanceRecords.itemCode, date: maintenanceRecords.date, km: maintenanceRecords.km }).from(maintenanceRecords).where(eq(maintenanceRecords.vehicleId, vehicle.id)),
    db.select().from(maintenanceRules).where(eq(maintenanceRules.fuelType, vehicle.fuelType)),
    db.select().from(maintenanceItems),
  ])

  const input = { modelYear: vehicle.modelYear, fuelType: vehicle.fuelType, vehicleModelId: vehicle.vehicleModelId, dailyKm: vehicle.dailyKm, readings, records }
  const ruleByItem = new Map(applicableRules(rules, vehicle.fuelType, vehicle.vehicleModelId).map((r) => [r.itemCode, r]))
  const itemByCode = new Map(items.map((i) => [i.code, i]))
  const order = (code: string) => itemByCode.get(code)?.sortOrder ?? 999

  const views = evaluateVehicle(input, rules, today)
    .map((r) => toItemView(r, { name: itemByCode.get(r.itemCode)?.name ?? r.itemCode }, { intervalMonths: ruleByItem.get(r.itemCode)?.intervalMonths ?? null }, today))
    .sort((a, b) => SEVERITY[a.status] - SEVERITY[b.status] || order(a.itemCode) - order(b.itemCode))

  return {
    today,
    vehicle: {
      title: vehicle.nickname ?? model?.name ?? vehicle.customModelName ?? '내 차',
      subtitle: [model?.generation, vehicle.modelYear, FUEL_LABELS[vehicle.fuelType]].filter(Boolean).join(' · '),
      estimatedKm: estimateOdometer(readings, vehicle.dailyKm, today),
      lastReadingDate: latestReading(readings)!.date,
      dailyKm: vehicle.dailyKm,
      monthlyKm: monthlyFromDaily(vehicle.dailyKm),
    },
    attention: views.filter((v) => v.status === 'OVERDUE' || v.status === 'DUE_SOON'),
    items: views,
  }
}
