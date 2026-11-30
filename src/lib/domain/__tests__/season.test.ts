import { describe, expect, it } from 'vitest'
import { SEASONAL_ITEMS } from '../../../server/db/seeds/maintenance'
import { isSeasonStartMonth, seasonalItemsFor, seasonOf } from '../season'

describe('seasonOf', () => {
  it('겨울은 11~2월, 시즌 키는 시작 연도', () => {
    expect(seasonOf('2026-11-26')).toEqual({ season: 'WINTER', seasonKey: '2026-WINTER' })
    expect(seasonOf('2026-12-31')).toEqual({ season: 'WINTER', seasonKey: '2026-WINTER' })
    expect(seasonOf('2027-01-10')).toEqual({ season: 'WINTER', seasonKey: '2026-WINTER' })
    expect(seasonOf('2027-02-28').seasonKey).toBe('2026-WINTER')
  })
  it('봄 3~5월 · 여름 6~8월 · 가을 9~10월', () => {
    expect(seasonOf('2027-03-01')).toEqual({ season: 'SPRING', seasonKey: '2027-SPRING' })
    expect(seasonOf('2027-05-31').season).toBe('SPRING')
    expect(seasonOf('2027-06-01')).toEqual({ season: 'SUMMER', seasonKey: '2027-SUMMER' })
    expect(seasonOf('2027-08-31').season).toBe('SUMMER')
    expect(seasonOf('2026-09-01')).toEqual({ season: 'FALL', seasonKey: '2026-FALL' })
    expect(seasonOf('2026-10-31').season).toBe('FALL')
  })
})

describe('isSeasonStartMonth', () => {
  it('3 · 6 · 9 · 11월만', () => {
    expect(['2026-03-15', '2026-06-01', '2026-09-30', '2026-11-02', '2026-12-01', '2027-01-01'].map(isSeasonStartMonth))
      .toEqual([true, true, true, true, false, false])
  })
})

describe('seasonalItemsFor', () => {
  it('제외 연료에 해당하는 점검은 빠진다', () => {
    expect(seasonalItemsFor(SEASONAL_ITEMS, 'WINTER', 'EV').some((i) => i.label.includes('부동액'))).toBe(false)
    expect(seasonalItemsFor(SEASONAL_ITEMS, 'WINTER', 'GASOLINE').some((i) => i.label.includes('부동액'))).toBe(true)
  })
  it('그 계절 항목만', () => {
    expect(seasonalItemsFor(SEASONAL_ITEMS, 'SPRING', 'GASOLINE').every((i) => i.season === 'SPRING')).toBe(true)
    expect(seasonalItemsFor(SEASONAL_ITEMS, 'SPRING', 'GASOLINE')).toHaveLength(3)
  })
})
