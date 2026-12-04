import { describe, expect, it } from 'vitest'
import { nearbyWashes } from '../carwash'

describe('세차장 데이터', () => {
  it('서울시청 반경 5km 에 세차장이 있고 모두 5km 안, 요금이 있는 곳도 있다', () => {
    const list = nearbyWashes(37.5666, 126.9784)
    expect(list.length).toBeGreaterThan(50)
    expect(list.every((w) => w.meters <= 5000)).toBe(true)
    expect(list.some((w) => Object.keys(w.prices).length > 0)).toBe(true)
  })
})
