// 규칙 엔진 결과 → 정비 항목 상세에 보일 문구 (설계 기능 사, Figma 10:90)
import { addDays } from '../domain/dates'
import type { IsoDate, ItemResult } from '../domain/types'
import { formatDueDate, formatKm, formatMonthDay, STATUS_LABELS } from '../format'
import type { ItemDetail } from '@/types'

type DetailCore = Omit<ItemDetail, 'itemCode' | 'name' | 'vehicleLabel' | 'description' | 'mapKeyword' | 'shopKeyword' | 'records' | 'readings' | 'latestReading'>

/** '12월 1일', 다른 해면 '2025년 10월 10일' */
function longDate(date: IsoDate, today: IsoDate): string {
  const [y, m, d] = date.split('-').map(Number)
  return `${y === Number(today.slice(0, 4)) ? '' : `${y}년 `}${m}월 ${d}일`
}

/** '2025/12/01' */
export const slashDate = (date: IsoDate) => date.replaceAll('-', '/')

export function cycleLabel(rule: { intervalKm: number | null; intervalMonths: number | null }): string {
  const parts = [rule.intervalKm !== null && `${formatKm(rule.intervalKm)} km`, rule.intervalMonths !== null && `${rule.intervalMonths}개월`]
  return parts.filter(Boolean).join(' 또는 ')
}

export function toItemDetail(a: {
  result: ItemResult
  item: { name: string; description: string }
  rule: { intervalKm: number | null; intervalMonths: number | null }
  dailyKm: number
  estimatedKm: number
  today: IsoDate
}): DetailCore {
  const { result: r, rule, today } = a
  const unknown = r.status === 'UNKNOWN'
  const lastDone = r.basis === 'RECORD' ? `${slashDate(r.lastDoneDate!)} · ${formatKm(r.lastDoneKm!)} km`
    : r.basis === 'GUESS' ? '기록 없음 · 연식 기준 추정'
      : '마지막 교체 시기를 알려주세요'
  const byDistance = r.remainingKm === null ? null : formatDueDate(addDays(today, Math.ceil(r.remainingKm / a.dailyKm)), today)

  return {
    status: r.status,
    statusLabel: STATUS_LABELS[r.status],
    guessed: r.basis === 'GUESS',
    nextDueLabel: r.expectedDate ? longDate(r.expectedDate, today) : '—',
    nextDueBasis: unknown ? '정비 기록을 입력하면 계산해요' : `${r.expectedBy === 'DISTANCE' ? '거리' : '기간'} 기준 · ${formatMonthDay(today)} 현재`,
    remainingDays: r.remainingDays === null ? '—' : r.remainingDays === 0 ? '오늘' : r.remainingDays < 0 ? `${-r.remainingDays}일 지남` : `${r.remainingDays}일`,
    remainingKm: r.remainingKm === null ? '—' : r.remainingKm <= 0 ? `약 ${formatKm(-r.remainingKm)} km 초과` : `약 ${formatKm(r.remainingKm)} km`,
    basis: [
      { label: '마지막 교체', value: lastDone },
      { label: '적용 교체 주기', value: cycleLabel(rule) },
      { label: '다음 교체 거리', value: r.nextDueKm === null ? '—' : `${formatKm(r.nextDueKm)} km` },
      { label: '추정 주행거리', value: `${formatKm(a.estimatedKm)} km` },
    ],
    byPeriod: r.nextDueDate ? formatDueDate(r.nextDueDate, today) : null,
    byDistance,
  }
}
