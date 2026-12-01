// 대시보드 데이터: 내 차 + 실측 + 기록 + 규칙 → 규칙 엔진 → 화면 문구 (설계 기능 라 · 마 · 바 · 아 · 자)
import { and, eq } from 'drizzle-orm'
import { SEASON_LABELS, toItemView } from '@/lib/dashboard/view'
import { calibrationSuggestion } from '@/lib/domain/calibration'
import { latestReading, monthlyFromDaily } from '@/lib/domain/odometer'
import { seasonalItemsFor, seasonOf } from '@/lib/domain/season'
import type { IsoDate, ItemStatus } from '@/lib/domain/types'
import type { DashboardData } from '@/types'
import type { Db } from '@/server/db/client'
import { calibrationDismissals, seasonalChecks, seasonalItems } from '@/server/db/schema'
import { loadVehicleContext } from '@/server/vehicles/context'

const SEVERITY: Record<ItemStatus, number> = { OVERDUE: 0, DUE_SOON: 1, OK: 2, UNKNOWN: 3 }

export async function getDashboard(db: Db, userId: string, today: IsoDate): Promise<DashboardData | null> {
  const ctx = await loadVehicleContext(db, userId)
  if (!ctx) return null
  const { vehicle, readings, itemByCode, applicable } = ctx
  const ruleByItem = new Map(applicable.map((r) => [r.itemCode, r]))
  const order = (code: string) => itemByCode.get(code)?.sortOrder ?? 999

  const views = ctx.evaluate(today)
    .map((r) => toItemView(r, { name: itemByCode.get(r.itemCode)?.name ?? r.itemCode }, { intervalMonths: ruleByItem.get(r.itemCode)?.intervalMonths ?? null }, today))
    .sort((a, b) => SEVERITY[a.status] - SEVERITY[b.status] || order(a.itemCode) - order(b.itemCode))

  // 계절 점검 (설계 6.3): 이번 시즌 · 연료에 맞는 항목과 이번 시즌 체크
  const { season, seasonKey } = seasonOf(today)
  const [allSeasonal, checks, [dismissal]] = await Promise.all([
    db.select().from(seasonalItems),
    db.select({ id: seasonalChecks.seasonalItemId }).from(seasonalChecks).where(and(eq(seasonalChecks.vehicleId, vehicle.id), eq(seasonalChecks.seasonKey, seasonKey))),
    db.select({ dismissedAtReadingId: calibrationDismissals.dismissedAtReadingId }).from(calibrationDismissals).where(eq(calibrationDismissals.vehicleId, vehicle.id)),
  ])
  // 보정 제안 (설계 7.6): "그대로 두기"를 누른 실측 이후 새 실측이 없으면 띄우지 않는다
  const suggestion = calibrationSuggestion(readings, vehicle.dailyKm, dismissal?.dismissedAtReadingId ?? null)
  const checked = new Set(checks.map((c) => c.id))
  const seasonalList = seasonalItemsFor(allSeasonal, season, vehicle.fuelType).sort((a, b) => a.sortOrder - b.sortOrder)

  return {
    today,
    vehicle: {
      title: ctx.title,
      subtitle: ctx.subtitle,
      estimatedKm: ctx.estimate(today),
      lastReadingDate: latestReading(readings)!.date,
      dailyKm: vehicle.dailyKm,
      monthlyKm: monthlyFromDaily(vehicle.dailyKm),
    },
    attention: views.filter((v) => v.status === 'OVERDUE' || v.status === 'DUE_SOON'),
    items: views,
    calibration: suggestion && { currentDailyKm: vehicle.dailyKm, suggestedDailyKm: suggestion.actualDailyKm },
    seasonal: { ...SEASON_LABELS[season], items: seasonalList.map((i) => ({ id: i.id, label: i.label, checked: checked.has(i.id) })) },
    readings: readings.map(({ id, date, km }) => ({ id, date, km })),
  }
}
