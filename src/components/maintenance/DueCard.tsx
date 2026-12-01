// 다음 교체 예정 카드 (Figma 10:145)
import { StatusBadge } from '@/components/common/StatusBadge'
import type { ItemDetail } from '@/types'

export function DueCard({ d }: { d: ItemDetail }) {
  return (
    <section className="maintenance__due" aria-labelledby="due-title">
      <span className="icon icon--gauge maintenance__due-art" />
      <div className="maintenance__due-head">
        <h2 className="maintenance__due-title" id="due-title"><span className="icon icon--calendar" />다음 교체 예정</h2>
        <StatusBadge status={d.status} />
      </div>
      <p className="maintenance__due-date">{d.nextDueLabel}</p>
      <p className="maintenance__due-basis">{d.nextDueBasis}</p>
      <dl className="maintenance__due-stats">
        <div><dt>남은 기간</dt><dd>{d.remainingDays}</dd></div>
        <div><dt>남은 거리</dt><dd>{d.remainingKm}</dd></div>
      </dl>
      {d.guessed && <p className="maintenance__due-guess">기록 없음 · 추정 기준</p>}
    </section>
  )
}
