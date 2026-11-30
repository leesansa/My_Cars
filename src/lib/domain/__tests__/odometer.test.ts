import { describe, expect, it } from 'vitest'
import {
  checkNewReading,
  dailyFromMonthly,
  dailyKmFromCalculator,
  estimateOdometer,
  isValidDailyKm,
  latestReading,
  monthlyFromDaily,
} from '../odometer'

const r = (id: string, date: string, km: number) => ({ id, date, km })

describe('latestReading', () => {
  it('날짜가 가장 늦은 실측', () => {
    expect(latestReading([r('a', '2026-11-01', 42000), r('b', '2026-10-01', 41000)])?.id).toBe('a')
  })
  it('같은 날이면 km 가 큰 것', () => {
    expect(latestReading([r('a', '2026-11-01', 42000), r('b', '2026-11-01', 42100)])?.id).toBe('b')
    expect(latestReading([r('b', '2026-11-01', 42100), r('a', '2026-11-01', 42000)])?.id).toBe('b')
  })
  it('실측이 없으면 null', () => {
    expect(latestReading([])).toBeNull()
  })
})

describe('estimateOdometer', () => {
  it('설계 7.5: 42,000 + 31 × 25 = 42,775', () => {
    expect(estimateOdometer([r('a', '2026-11-01', 42000)], 31, '2026-11-26')).toBe(42775)
  })
  it('오늘이 실측일보다 이르면 실측 km 그대로', () => {
    expect(estimateOdometer([r('a', '2026-11-27', 42000)], 31, '2026-11-26')).toBe(42000)
  })
  it('실측이 없으면 오류', () => {
    expect(() => estimateOdometer([], 31, '2026-11-26')).toThrow()
  })
})

describe('주행 습관 계산기 · 환산', () => {
  it('(18×2×5 + 40) / 7 = 31.4 → 31', () => {
    expect(dailyKmFromCalculator({ commuteOneWayKm: 18, commuteDaysPerWeek: 5, weekendTotalKm: 40 })).toBe(31)
  })
  it('월 ↔ 일 (계수 30.4)', () => {
    expect(monthlyFromDaily(31)).toBe(942)
    expect(dailyFromMonthly(940)).toBe(31)
  })
  it('일 평균은 1~500 정수만', () => {
    expect([0, 1, 500, 501, 30.5].map(isValidDailyKm)).toEqual([false, true, true, false, false])
  })
})

describe('checkNewReading', () => {
  const ex = [r('a', '2026-10-01', 41000), r('b', '2026-11-01', 42000)]
  it('최신 뒤에 더 큰 값은 OK', () => {
    expect(checkNewReading(ex, { date: '2026-11-20', km: 42500 })).toBe('OK')
  })
  it('이전 실측보다 작으면 DECREASING', () => {
    expect(checkNewReading(ex, { date: '2026-11-20', km: 41900 })).toBe('DECREASING')
  })
  it('이후 실측보다 크면 DECREASING', () => {
    expect(checkNewReading(ex, { date: '2026-10-15', km: 42100 })).toBe('DECREASING')
  })
  it('사이에 끼는 값은 OK', () => {
    expect(checkNewReading(ex, { date: '2026-10-15', km: 41500 })).toBe('OK')
  })
})
