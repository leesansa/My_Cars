// 규칙 엔진 결과 → 대시보드에 보일 문구 (설계 5.2 · 5.4)
import type { IsoDate, ItemResult } from '@/lib/domain/types'
import { formatDueDate, formatKm, STATUS_LABELS } from '@/lib/format'
import type { ItemView } from '@/types'

export function toItemView(result: ItemResult, item: { name: string }, rule: { intervalMonths: number | null }, today: IsoDate): ItemView {
  const { status, remainingKm, remainingDays, expectedDate } = result

  let summary: string
  if (status === 'UNKNOWN') summary = '마지막 교체 시기를 알려주세요'
  else if (status === 'OVERDUE' && remainingDays !== null && remainingDays <= 0) summary = `기간 초과 · ${rule.intervalMonths}개월 경과`
  else if (status === 'OVERDUE' && remainingKm !== null) summary = `약 ${formatKm(-remainingKm)}km 초과`
  else if (remainingKm !== null) summary = `약 ${formatKm(remainingKm)}km 남음`
  else summary = `약 ${remainingDays}일 남음`

  const expectedLabel = expectedDate ? formatDueDate(expectedDate, today) : '—'
  return {
    itemCode: result.itemCode,
    name: item.name,
    status,
    statusLabel: STATUS_LABELS[status],
    guessed: result.basis === 'GUESS',
    summary,
    // 이미 지난 항목에는 "예상"을 붙이지 않는다
    attentionSummary: status === 'OVERDUE' || status === 'UNKNOWN' || !expectedDate ? summary : `${summary} · ${expectedLabel} 예상`,
    progressPercent: status === 'UNKNOWN' ? null : Math.round(result.progress * 100),
    expectedLabel,
    expectedByLabel: result.expectedBy === 'DISTANCE' ? '거리 기준' : result.expectedBy === 'PERIOD' ? '기간 기준' : null,
  }
}
