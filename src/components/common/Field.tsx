// 입력칸 한 묶음: 라벨 · 입력 · 도움말 · 오류. 오류는 aria-describedby 로 입력과 연결한다
import type { ReactNode } from 'react'

export function Field({ id, label, optional, required, hint, error, wide, fixed, invalid, children }: {
  id: string
  label: string
  optional?: boolean
  /** 라벨 옆 "(필수)" (Figma 10:720) */
  required?: boolean
  hint?: string
  error?: string
  wide?: boolean
  /** 오류를 고친 직후 (초록 테두리) */
  fixed?: boolean
  /** 문구 없이 틀린 칸으로만 표시 (오류 문구를 따로 보여 주는 칸) */
  invalid?: boolean
  children: (a11y: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode
}) {
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined
  return (
    <div className={`field${wide ? ' is-wide' : ''}${fixed ? ' is-fixed' : ''}`}>
      <label className="field__label" id={`${id}-label`} htmlFor={id}>
        {label}
        {optional && <span className="field__optional"> (선택)</span>}
        {required && <span className="field__optional"> (필수)</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error) || Boolean(invalid), 'aria-describedby': describedBy })}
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
