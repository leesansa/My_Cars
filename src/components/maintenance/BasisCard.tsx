// 교체 시기 계산 근거 (Figma 10:182)
import type { ItemDetail } from '@/types'

export function BasisCard({ d }: { d: ItemDetail }) {
  const periodFirst = d.nextDueBasis.startsWith('기간')
  return (
    <section className="maintenance__basis" aria-labelledby="basis-title">
      <h2 className="maintenance__heading" id="basis-title">교체 시기 계산 근거</h2>
      <dl className="maintenance__basis-grid">
        {d.basis.map((b) => (
          <div key={b.label}><dt>{b.label}</dt><dd>{b.value}</dd></div>
        ))}
      </dl>
      {(d.byPeriod || d.byDistance) && (
        <>
          <dl className="maintenance__by">
            {d.byPeriod && <div className={periodFirst ? 'is-on' : ''}><dt>기간 기준</dt><dd>{d.byPeriod}</dd></div>}
            {d.byDistance && <div className={periodFirst ? '' : 'is-on'}><dt>거리 기준</dt><dd>{d.byDistance}</dd></div>}
          </dl>
          <p className="maintenance__note">두 기준 중 먼저 도달하는 날을 교체 예정일로 보여줘요.</p>
        </>
      )}
    </section>
  )
}
