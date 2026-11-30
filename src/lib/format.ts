// 화면 표시 형식 (설계 5.4): 숫자는 천 단위 구분, 날짜는 올해면 M/D, 다른 해면 YYYY/MM
import type { FuelType, IsoDate, ItemStatus } from './domain/types'

export function formatKm(km: number): string {
  return km.toLocaleString('ko-KR')
}

export function formatMonthDay(date: IsoDate): string {
  const [, m, d] = date.split('-').map(Number)
  return `${m}/${d}`
}

export function formatDueDate(date: IsoDate, today: IsoDate): string {
  return date.slice(0, 4) === today.slice(0, 4) ? formatMonthDay(date) : `${date.slice(0, 4)}/${date.slice(5, 7)}`
}

export const FUEL_LABELS: Record<FuelType, string> = {
  GASOLINE: '가솔린',
  DIESEL: '디젤',
  LPG: 'LPG',
  HYBRID: '하이브리드',
  EV: '전기',
}

export const STATUS_LABELS: Record<ItemStatus, string> = {
  OK: '양호',
  DUE_SOON: '곧 교체',
  OVERDUE: '교체 필요',
  UNKNOWN: '정보 없음',
}
