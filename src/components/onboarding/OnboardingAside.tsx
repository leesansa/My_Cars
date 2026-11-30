// 데스크톱 왼쪽 남색 패널 · 모바일 위쪽 단계 탭 (Figma 7:104 · 7:259)
const STEPS = [
  { title: '차량 등록', desc: '차량 정보와 계기판 주행거리' },
  { title: '주행 습관', desc: '평소 주행거리 계산' },
  { title: '최근 정비', desc: '기억나는 교체 기록 입력' },
]

export function OnboardingSteps({ step, variant }: { step: 1 | 2 | 3; variant: 'aside' | 'tabs' }) {
  return (
    <ol className={variant === 'aside' ? 'onboarding__steps' : 'onboarding__tabs'}>
      {STEPS.map((s, i) => {
        const n = i + 1
        const state = n < step ? 'is-done' : n === step ? 'is-on' : ''
        return (
          <li key={s.title} className={`onboarding__step ${state}`} aria-current={n === step ? 'step' : undefined}>
            <span className="onboarding__step-num">{n < step ? <span className="icon icon--check" aria-label="완료" /> : n}</span>
            <span className="onboarding__step-text">
              <b>{s.title}</b>
              {variant === 'aside' && <small>{s.desc}</small>}
            </span>
            {variant === 'aside' && n <= step && <span className="onboarding__step-state">{n < step ? '완료' : '진행 중'}</span>}
          </li>
        )
      })}
    </ol>
  )
}

export function OnboardingAside({ step, summary }: { step: 1 | 2 | 3; summary: { title: string; subtitle: string } | null }) {
  return (
    <aside className="onboarding__aside" aria-label="진행 단계">
      <h2 className="onboarding__aside-title">내 차 설정</h2>
      <p className="onboarding__aside-lead">차량과 주행 습관을 바탕으로<br />다음 정비 시기를 계산해요.</p>
      <OnboardingSteps step={step} variant="aside" />
      {summary && (
        <div className="onboarding__car">
          <span className="onboarding__car-icon">
            <span className="icon icon--car" />
          </span>
          <span>
            <b>{summary.title}</b>
            <small>{summary.subtitle}</small>
          </span>
        </div>
      )}
    </aside>
  )
}
