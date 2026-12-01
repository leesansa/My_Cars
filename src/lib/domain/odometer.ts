// 주행거리: 추정(설계 기능 라), 주행 습관 계산기(기능 다), 실측 감소 금지(기능 아)
import { daysBetween } from './dates'
import type { IsoDate, Reading } from './types'

const DAYS_PER_MONTH = 30.4

/** 날짜가 같으면 주행거리가 큰 기록을 최신으로 본다. */
export function isLaterReading(candidate: Reading, current: Reading): boolean {
  return candidate.date > current.date || (candidate.date === current.date && candidate.km > current.km)
}

/** 최신 실측 = 날짜가 가장 늦고, 같으면 km 가 가장 큰 것 (배열 순서와 무관). 정비 기록에도 같은 규칙을 쓴다 */
export function latestReading<T extends Reading>(readings: T[]): T | null {
  let best: T | null = null
  for (const x of readings) {
    if (!best || isLaterReading(x, best)) best = x
  }
  return best
}

/** 오늘 추정 주행거리. 오늘이 실측일보다 이르면(시계 차이) 실측 km 보다 작아지지 않게 한다 */
export function estimateOdometer(readings: Reading[], dailyKm: number, today: IsoDate): number {
  const latest = latestReading(readings)
  if (!latest) throw new Error('실측이 없어 주행거리를 추정할 수 없습니다')
  return latest.km + dailyKm * Math.max(0, daysBetween(latest.date, today))
}

export function dailyKmFromCalculator(i: { commuteOneWayKm: number; commuteDaysPerWeek: number; weekendTotalKm: number }): number {
  return Math.round((i.commuteOneWayKm * 2 * i.commuteDaysPerWeek + i.weekendTotalKm) / 7)
}

export function monthlyFromDaily(daily: number): number {
  return Math.round(daily * DAYS_PER_MONTH)
}

export function dailyFromMonthly(monthly: number): number {
  return Math.round(monthly / DAYS_PER_MONTH)
}

export function isValidDailyKm(n: number): boolean {
  return Number.isInteger(n) && n >= 1 && n <= 500
}

/** 새 실측이 날짜 순서상 앞 실측보다 작거나 뒤 실측보다 크면 DECREASING (계기판 오입력) */
export function checkNewReading(existing: Reading[], next: { date: IsoDate; km: number }): 'OK' | 'DECREASING' {
  const bad = existing.some((x) => (x.date <= next.date && x.km > next.km) || (x.date > next.date && x.km < next.km))
  return bad ? 'DECREASING' : 'OK'
}
