// 전체 정비 항목 (Figma 9:292 데스크톱 표 · 9:694 모바일 카드). 항목 이름이 상세 화면 링크
import Link from 'next/link'
import { StatusBadge } from '@/components/common/StatusBadge'
import type { ItemStatus } from '@/lib/domain/types'
import type { ItemView } from '@/types'

const BAR_CLASS: Record<ItemStatus, string> = { OK: 'is-ok', DUE_SOON: 'is-soon', OVERDUE: 'is-over', UNKNOWN: 'is-unknown' }

export function ItemList({ items }: { items: ItemView[] }) {
  return (
    <section className="dashboard__panel" aria-labelledby="items-title">
      <div className="dashboard__panel-head">
        <h2 className="dashboard__heading" id="items-title">전체 정비 항목</h2>
        <span className="dashboard__count">{items.length}개 항목</span>
      </div>
      <div className="dashboard__columns" aria-hidden="true">
        <span>정비 항목</span>
        <span>상태</span>
        <span>진행률</span>
        <span>예상 도래일</span>
      </div>
      <ul className="dashboard__items">
        {items.map((item) => (
          <li key={item.itemCode} className="dashboard__item">
            <div className="dashboard__item-name">
              <Link href={item.href} className="dashboard__item-link"><b>{item.name}</b></Link>
              <span>{item.summary}</span>
              {item.guessed && <span className="dashboard__guess">기록 없음 · 추정 기준</span>}
            </div>
            <div className="dashboard__item-status">
              <StatusBadge status={item.status} />
            </div>
            <div className="dashboard__item-progress">
              <span>진행률 {item.progressPercent === null ? '—' : `${item.progressPercent}%`}</span>
              {item.progressPercent !== null && (
                <span
                  className={`dashboard__bar ${BAR_CLASS[item.status]}`}
                  role="progressbar"
                  aria-label={`${item.name} 진행률`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(100, item.progressPercent)}
                  style={{ '--progress': `${Math.min(100, item.progressPercent)}%` } as React.CSSProperties}
                />
              )}
            </div>
            <div className="dashboard__item-due">
              <span className="sr-only">예상 도래일 </span>
              <b>{item.expectedLabel}</b>
              {item.expectedByLabel && <span>{item.expectedByLabel}</span>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
