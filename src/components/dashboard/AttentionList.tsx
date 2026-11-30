// 먼저 확인할 정비: 교체 필요 → 곧 교체 카드 (Figma 9:174). 상세 화면이 생기면(계획 4) 카드를 링크로 바꾼다
import { StatusBadge } from '@/components/common/StatusBadge'
import type { ItemView } from '@/types'

export function AttentionList({ items }: { items: ItemView[] }) {
  if (!items.length) return null
  return (
    <section className="dashboard__section" aria-labelledby="attention-title">
      <h2 className="dashboard__heading" id="attention-title">먼저 확인할 정비</h2>
      <ul className="dashboard__attention">
        {items.map((item) => (
          <li key={item.itemCode} className={`dashboard__alert ${item.status === 'OVERDUE' ? 'is-over' : 'is-soon'}`}>
            <span className="dashboard__alert-icon">
              <span className={`icon icon--${item.status === 'OVERDUE' ? 'warning' : 'clock'}`} />
            </span>
            <span className="dashboard__alert-text">
              <StatusBadge status={item.status} />
              <b className="dashboard__alert-name">{item.name}</b>
              <span className="dashboard__alert-summary">{item.attentionSummary}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
