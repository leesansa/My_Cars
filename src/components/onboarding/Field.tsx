// 입력칸 한 묶음: 라벨 · 입력 · 도움말 · 오류. 오류는 aria-describedby 로 입력과 연결한다
import type { ReactNode } from 'react'

export function Field({ id, label, optional, hint, error, wide, children }: {
  id: string
  label: string
  optional?: boolean
  hint?: string
  error?: string
  wide?: boolean
  children: (a11y: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode
}) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined
  return (
    <div className={`onboarding__field${wide ? ' is-wide' : ''}`}>
      <label className="onboarding__label" htmlFor={id}>
        {label}
        {optional && <span className="onboarding__optional"> (선택)</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {error && (
        <p className="onboarding__error" id={`${id}-error`}>
          {error}
        </p>
      )}
      {hint && (
        <p className="onboarding__hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  )
}

/** 단위(km · 일)가 오른쪽에 붙은 입력칸 */
export function UnitInput({ unit, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { unit: string }) {
  return (
    <span className="onboarding__control">
      <input className="onboarding__input" type="text" inputMode="numeric" autoComplete="off" {...props} />
      <span className="onboarding__unit" aria-hidden="true">
        {unit}
      </span>
    </span>
  )
}

/** 아래 꺾쇠가 붙은 선택칸 */
export function SelectInput(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="onboarding__control">
      <select className="onboarding__input onboarding__select" {...props} />
      <span className="icon icon--chevron-down onboarding__unit" />
    </span>
  )
}
