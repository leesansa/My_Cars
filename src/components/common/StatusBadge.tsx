// 정비 상태 배지: 색만으로 구분하지 않도록 늘 글자를 함께 쓴다 (설계 5.4)
import type { ItemStatus } from '@/lib/domain/types'
import { STATUS_LABELS } from '@/lib/format'

const STATUS_CLASS: Record<ItemStatus, string> = { OK: 'is-ok', DUE_SOON: 'is-soon', OVERDUE: 'is-over', UNKNOWN: 'is-unknown' }

export function StatusBadge({ status }: { status: ItemStatus }) {
  return <span className={`status-badge ${STATUS_CLASS[status]}`}>{STATUS_LABELS[status]}</span>
}
