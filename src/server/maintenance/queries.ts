// 정비 항목 상세 (설계 기능 사, Figma 10:90). 내 차 연료에 없는 항목이면 null(404)
import { latestReading } from '@/lib/domain/odometer'
import type { IsoDate } from '@/lib/domain/types'
import { formatKm } from '@/lib/format'
import { slashDate, toItemDetail } from '@/lib/maintenance/view'
import { oilLabel } from '@/lib/records/schema'
import type { ItemDetail } from '@/types'
import type { Db } from '@/server/db/client'
import { loadVehicleContext } from '@/server/vehicles/context'

export async function getItemDetail(db: Db, userId: string, itemCode: string, today: IsoDate): Promise<ItemDetail | null> {
  const ctx = await loadVehicleContext(db, userId)
  if (!ctx) return null
  const rule = ctx.applicable.find((r) => r.itemCode === itemCode)
  const item = ctx.itemByCode.get(itemCode)
  const result = ctx.evaluate(today).find((r) => r.itemCode === itemCode)
  if (!rule || !item || !result) return null

  const records = ctx.records
    .filter((r) => r.itemCode === itemCode)
    .sort((a, b) => b.date.localeCompare(a.date) || b.km - a.km)
    .map((r) => ({
      id: r.id,
      // 온보딩 기록은 월 단위 근사값이라 월까지만
      date: r.source === 'ONBOARDING' ? slashDate(r.date).slice(0, 7) : slashDate(r.date),
      km: `${formatKm(r.km)} km`,
      cost: r.cost === null ? '—' : `${formatKm(r.cost)}원`,
      memo: [oilLabel(r), r.memo].filter(Boolean).join('\n') || '—',
      value: { date: r.date, km: r.km, cost: r.cost, memo: r.memo, oilProduct: r.oilProduct, oilViscosity: r.oilViscosity, filterProduct: r.filterProduct },
    }))
  const latest = latestReading(ctx.readings)!

  return {
    itemCode,
    name: item.name,
    vehicleLabel: `${ctx.title} · ${ctx.subtitle}`,
    description: item.description,
    mapKeyword: item.mapKeyword,
    shopKeyword: item.shopKeyword,
    ...toItemDetail({ result, item, rule, dailyKm: ctx.vehicle.dailyKm, estimatedKm: ctx.estimate(today), today }),
    records,
    readings: ctx.readings.map(({ id, date, km }) => ({ id, date, km })),
    latestReading: { date: latest.date, km: latest.km },
  }
}
