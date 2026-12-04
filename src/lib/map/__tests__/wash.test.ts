import { describe, expect, it } from 'vitest'
import { distanceM, nearbyWashRows, sortWashes, washPrices, type WashRow } from '../wash'

describe('세차장', () => {
  it('거리: 위도 0.01도 ≈ 1.11km', () => {
    expect(distanceM(37.5, 127, 37.51, 127)).toBeCloseTo(1112, -1)
    expect(distanceM(37.5, 127, 37.5, 127)).toBe(0)
  })

  const row = (id: string, dLat: number, prices: [number | null, number | null, number | null] = [null, null, null]): WashRow =>
    [id, `세차${id}`, `주소${id}`, null, 37.5 + dLat, 127, ...prices]

  it('반경 안만, 요금은 종류별로, 카카오맵 링크', () => {
    const list = nearbyWashRows([row('A', 0.01, [3000, null, 2000]), row('B', 0.1)], 37.5, 127, 5000)
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ id: 'A', name: '세차A', distance: '1.1 km', prices: { auto: 3000, self: 2000 }, phone: null })
    expect(list[0].prices).not.toHaveProperty('hand')
    expect(list[0].url).toMatch(/^https:\/\/map\.kakao\.com\/link\/map\//)
  })

  it('최저가순: 고른 종류 요금 있는 곳 싼 순 → 나머지 거리순. 거리순은 모두 거리순', () => {
    const list = nearbyWashRows([
      row('far-cheap', 0.03, [2000, null, null]),
      row('near-pricey', 0.01, [5000, null, null]),
      row('near-none', 0.005),
      row('self-only', 0.002, [null, null, 1000]),
      row('same-price-nearer', 0.02, [2000, null, null]),
    ], 37.5, 127, 5000)
    expect(sortWashes(list, 'price', 'auto').map((w) => w.id)).toEqual(['same-price-nearer', 'far-cheap', 'near-pricey', 'self-only', 'near-none'])
    expect(sortWashes(list, 'price', 'self').map((w) => w.id)[0]).toBe('self-only')
    expect(sortWashes(list, 'distance', 'auto').map((w) => w.id)).toEqual(['self-only', 'near-none', 'near-pricey', 'same-price-nearer', 'far-cheap'])
  })

  it('요금 한 줄 (종류 순서 고정, 없으면 빈 문자열)', () => {
    expect(washPrices({ self: 2000, auto: 13000 })).toBe('자동세차 13,000원 · 셀프세차 2,000원')
    expect(washPrices({})).toBe('')
  })
})
