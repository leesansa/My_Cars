// 주행 패턴 보정 제안 (설계 기능 아, 7.6)
import { daysBetween } from './dates'
import { latestReading } from './odometer'
import type { Reading } from './types'

const WINDOW_DAYS = 180
const MIN_GAP_DAYS = 14
const MIN_DIFF = 0.2

/**
 * 기준 실측 = 최신 실측으로부터 180일 이내 중 가장 오래된 것. 간격 14일 이상, 설정값과 20% 이상 차이면 제안.
 * dismissedAtReadingId: 사용자가 "그대로 두기"를 누른 시점의 최신 실측 id — 새 실측이 생기기 전까지 다시 띄우지 않는다
 */
export function calibrationSuggestion(
  readings: Reading[], dailyKm: number, dismissedAtReadingId: string | null,
): { actualDailyKm: number; fromReadingId: string; toReadingId: string } | null {
  const rn = latestReading(readings)
  if (!rn || rn.id === dismissedAtReadingId) return null

  let r0: Reading = rn
  for (const x of readings) {
    if (daysBetween(x.date, rn.date) > WINDOW_DAYS) continue
    if (x.date < r0.date || (x.date === r0.date && x.km < r0.km)) r0 = x
  }
  const days = daysBetween(r0.date, rn.date)
  if (r0 === rn || days < MIN_GAP_DAYS) return null

  const actual = Math.round((rn.km - r0.km) / days)
  if (Math.abs(actual - dailyKm) / dailyKm < MIN_DIFF) return null
  return { actualDailyKm: actual, fromReadingId: r0.id, toReadingId: rn.id }
}
