// 날짜 · 월 선택 달력(DatePicker)이 쓰는 순수 계산. 값은 입력칸과 같은 'YYYY-MM-DD' · 'YYYY-MM' 문자열
import { addDays, addMonths } from './domain/dates'

export type PickerMode = 'date' | 'month'

const WEEKDAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일']
export const WEEKDAY_SHORT = ['일', '월', '화', '수', '목', '금', '토']

const pad = (n: number) => String(n).padStart(2, '0')

/** 달력이 보여 주는 달 (m 은 1~12) */
export interface ViewMonth { y: number; m: number }

export const monthValue = (y: number, m: number) => `${y}-${pad(m)}`
export const dateValue = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`

/** 'YYYY-MM(-DD)' → 그 값이 있는 달 */
export function viewOf(value: string): ViewMonth {
  const [y, m] = value.split('-').map(Number)
  return { y, m }
}

export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()

/** 1일의 요일 (0 = 일요일) */
export const firstWeekday = (y: number, m: number) => new Date(Date.UTC(y, m - 1, 1)).getUTCDay()

/** 6주 × 7칸 날짜판. 그 달이 아닌 칸은 null */
export function monthCells(y: number, m: number): (string | null)[] {
  const off = firstWeekday(y, m)
  const n = daysInMonth(y, m)
  return Array.from({ length: 42 }, (_, i) => {
    const d = i - off + 1
    return d >= 1 && d <= n ? dateValue(y, m, d) : null
  })
}

/** 값을 [min, max] 안으로 (같은 형식끼리 문자열 비교) */
export const clampValue = (v: string, min: string, max: string) => (v < min ? min : v > max ? max : v)

/** 방향키 이동: 날짜판은 하루 · 한 주, 월판은 한 달 · 한 줄(3달) */
export function stepValue(mode: PickerMode, v: string, step: number): string {
  return mode === 'date' ? addDays(v, step) : addMonths(`${v}-01`, step).slice(0, 7)
}

/** PageUp · PageDown: 날짜판은 한 달, 월판은 한 해 */
export function pageValue(mode: PickerMode, v: string, n: number): string {
  return mode === 'date' ? addMonths(v, n) : addMonths(`${v}-01`, n * 12).slice(0, 7)
}

/** 달 번호 (비교 · 방향 계산용) */
export const monthIndex = ({ y, m }: ViewMonth) => y * 12 + (m - 1)

/** 화면 읽기 프로그램이 읽는 날짜: '2026년 12월 4일 금요일' */
export function dateLabel(v: string): string {
  const [y, m, d] = v.split('-').map(Number)
  return `${y}년 ${m}월 ${d}일 ${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}`
}

/** 입력칸에 보이는 값: 날짜는 'YYYY-MM-DD' 그대로, 월은 '2026년 11월' */
export function displayValue(mode: PickerMode, v: string): string {
  if (mode === 'date') return v
  const { y, m } = viewOf(v)
  return `${y}년 ${m}월`
}
