// 계절 정비 안내 (설계 기능 자, 6.3). 겨울(11~2월)의 시즌 키는 시작 연도 (2027-01 → 2026-WINTER)
import type { FuelType, IsoDate } from './types'

export type Season = 'SPRING' | 'SUMMER' | 'FALL' | 'WINTER'

export function seasonOf(date: IsoDate): { season: Season; seasonKey: string } {
  const [year, month] = date.split('-').map(Number)
  let season: Season
  let seasonYear = year
  if (month >= 3 && month <= 5) season = 'SPRING'
  else if (month >= 6 && month <= 8) season = 'SUMMER'
  else if (month >= 9 && month <= 10) season = 'FALL'
  else {
    season = 'WINTER'
    if (month <= 2) seasonYear = year - 1
  }
  return { season, seasonKey: `${seasonYear}-${season}` }
}

/** 계절이 시작되는 달 (3 · 6 · 9 · 11월) — 이 달의 일일 작업에서 계절 알림을 한 번 보낸다 */
export function isSeasonStartMonth(date: IsoDate): boolean {
  return [3, 6, 9, 11].includes(Number(date.slice(5, 7)))
}

export function seasonalItemsFor<T extends { season: Season; excludedFuelTypes: FuelType[] }>(
  items: T[], season: Season, fuel: FuelType,
): T[] {
  return items.filter((i) => i.season === season && !i.excludedFuelTypes.includes(fuel))
}
