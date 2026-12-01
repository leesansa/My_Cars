// 입력칸 한 묶음: 라벨 · 입력 · 도움말 · 오류. 오류는 aria-describedby 로 입력과 연결한다
import type { ReactNode } from 'react'

export function Field({ id, label, optional, required, hint, error, wide, children }: {
  id: string
  label: string
  optional?: boolean
  /** 라벨 옆 "(필수)" (Figma 10:720) */
  required?: boolean
  hint?: string
  error?: string
  wide?: boolean
  children: (a11y: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode
}) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined
  return (
    <div className={`field${wide ? ' is-wide' : ''}`}>
      <label className="field__label" htmlFor={id}>
        {label}
        {optional && <span className="field__optional"> (선택)</span>}
        {required && <span className="field__optional"> (필수)</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {error && (
        <p className="field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
      {hint && (
        <p className="field__hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  )
}

/** 단위(km · 일)가 오른쪽에 붙은 입력칸 */
export function UnitInput({ unit, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { unit: string }) {
  return (
    <span className="field__control">
      <input className="field__input" type="text" inputMode="numeric" autoComplete="off" {...props} />
      <span className="field__unit" aria-hidden="true">
        {unit}
      </span>
    </span>
  )
}

/** 아래 꺾쇠가 붙은 선택칸 */
export function SelectInput(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="field__control">
      <select className="field__input field__select" {...props} />
      <span className="icon icon--chevron-down field__unit" />
    </span>
  )
}
