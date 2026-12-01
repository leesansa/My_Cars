// 정비 · 실측 기록 타임라인 (Figma 13:90)
import { buildTimeline } from '@/lib/records/timeline'
import type { Timeline, TimelineFilter } from '@/types'
import type { Db } from '@/server/db/client'
import { loadVehicleContext } from '@/server/vehicles/context'

export async function getTimeline(db: Db, userId: string, filter: TimelineFilter): Promise<Timeline | null> {
  const ctx = await loadVehicleContext(db, userId)
  if (!ctx) return null
  const t = buildTimeline({
    readings: ctx.readings,
    records: ctx.records.map((r) => ({ ...r, itemName: ctx.itemByCode.get(r.itemCode)?.name ?? r.itemCode })),
  }, filter)
  return { vehicleLabel: `${ctx.title} · ${ctx.subtitle}`, ...t }
}
