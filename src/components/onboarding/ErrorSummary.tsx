// Lucian UX/UI Prompt #244 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#244
// 1단계 오류 요약: 틀린 칸 목록을 위에 펼치고, 항목을 누르면 그 칸으로 간다. 고친 칸은 줄이 그어지고 숫자가 줄어든다
import type { ErrorTarget } from '@/lib/onboarding/form'

export function ErrorSummary({ items, onGo }: { items: (ErrorTarget & { fixed: boolean })[]; onGo: (id: string) => void }) {
  const left = items.filter((i) => !i.fixed).length
  return (
    // 항상 그려 두고 높이만 접고 펴서 부드럽게 열고 닫는다. 접혔을 때는 inert 로 읽기 · 포커스에서 뺀다
    <div className={`error-summary${left > 0 ? ' is-open' : ''}`} role="alert" inert={left === 0}>
      <div className="error-summary__clip">
        <div className="error-summary__box">
          <p className="error-summary__title">
            <span className="error-summary__mark" aria-hidden="true">!</span>
            {left}개 항목을 확인해 주세요
          </p>
          <ul className="error-summary__list">
            {items.map((i) => (
              <li key={i.id} className={i.fixed ? 'is-fixed' : undefined}>
                <a href={`#${i.id}`} onClick={(e) => { e.preventDefault(); onGo(i.id) }}>{i.label}</a>
                {i.fixed && <span className="error-summary__done"> 고쳤어요</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
