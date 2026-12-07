// 정비 · 실측 기록 타임라인 (Figma 13:90)
import { eq } from 'drizzle-orm'
import { maintenanceItems, maintenanceRecords, odometerReadings } from '@/server/db/schema'
import { buildTimeline } from '@/lib/records/timeline'
import type { Timeline, TimelineFilter } from '@/types'
import type { Db } from '@/server/db/client'
import { getVehicleSummary } from '@/server/vehicles/queries'

export async function getTimeline(db: Db, userId: string, filter: TimelineFilter): Promise<Timeline | null> {
  const ctx = await getVehicleSummary(db, userId)
  if (!ctx) return null
  const vehicleId = ctx.vehicle.id
  const [readings, records] = await Promise.all([
    db.select({ id: odometerReadings.id, date: odometerReadings.date, km: odometerReadings.km, source: odometerReadings.source })
      .from(odometerReadings).where(eq(odometerReadings.vehicleId, vehicleId)),
    db.select({
      id: maintenanceRecords.id, itemCode: maintenanceRecords.itemCode, itemName: maintenanceItems.name, date: maintenanceRecords.date,
      km: maintenanceRecords.km, cost: maintenanceRecords.cost, memo: maintenanceRecords.memo,
      oilProduct: maintenanceRecords.oilProduct, oilViscosity: maintenanceRecords.oilViscosity, filterProduct: maintenanceRecords.filterProduct,
      source: maintenanceRecords.source, odometerReadingId: maintenanceRecords.odometerReadingId,
    }).from(maintenanceRecords).innerJoin(maintenanceItems, eq(maintenanceRecords.itemCode, maintenanceItems.code))
      .where(eq(maintenanceRecords.vehicleId, vehicleId)),
  ])
  return { vehicleTitle: ctx.title, vehicleSubtitle: ctx.subtitle, ...buildTimeline({ readings, records }, filter) }
}
