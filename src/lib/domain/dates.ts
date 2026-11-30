// KST 날짜 유틸. 로컬 시간대에 기대지 않도록 모두 UTC 로 계산한다
import type { IsoDate } from './types'

const DAY_MS = 86_400_000
const KST_OFFSET_MS = 9 * 60 * 60 * 1000

function parse(d: IsoDate): [number, number, number] {
  const [y, m, day] = d.split('-').map(Number)
  return [y, m, day]
}

function format(ms: number): IsoDate {
  return new Date(ms).toISOString().slice(0, 10)
}

function toMs(d: IsoDate): number {
  const [y, m, day] = parse(d)
  return Date.UTC(y, m - 1, day)
}

/** 시각(UTC) → KST 날짜 */
export function toKstDate(now: Date): IsoDate {
  return format(now.getTime() + KST_OFFSET_MS)
}

export function addDays(d: IsoDate, n: number): IsoDate {
  return format(toMs(d) + n * DAY_MS)
}

/** 결과 달에 그 날짜가 없으면 그 달의 마지막 날 (1/31 + 1개월 = 2/28) */
export function addMonths(d: IsoDate, n: number): IsoDate {
  const [y, m, day] = parse(d)
  const total = y * 12 + (m - 1) + n
  const ty = Math.floor(total / 12)
  const tm = total - ty * 12
  const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate()
  return format(Date.UTC(ty, tm, Math.min(day, lastDay)))
}

/** to − from (일) */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toMs(to) - toMs(from)) / DAY_MS)
}
