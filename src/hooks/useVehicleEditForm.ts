'use client'
// 설정의 차량 · 주행 습관 수정 폼 상태. 검증 규칙은 lib(parseVehicleEdit), 여기는 상태 · 제출 · 포커스만
import { useState, useTransition } from 'react'
import type { IsoDate } from '@/lib/domain/types'
import { clearTouchedErrors, toInput, type WizardState } from '@/lib/onboarding/form'
import type { FieldErrors } from '@/lib/validation/fields'
import { parseVehicleEdit } from '@/lib/vehicles/schema'

export function useVehicleEditForm({ initial, today, submit }: {
  initial: WizardState
  today: IsoDate
  submit: (input: unknown) => Promise<{ fieldErrors: FieldErrors }>
}) {
  const [state, setState] = useState(initial)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [pending, startTransition] = useTransition()

  function set(patch: Partial<WizardState>) {
    setState((s) => ({ ...s, ...patch }))
    setErrors((e) => clearTouchedErrors(e, Object.keys(patch)))
  }

  function save() {
    const input = toInput(state, [])
    const r = parseVehicleEdit(input, today)
    if (!r.ok) {
      setErrors(r.fieldErrors)
      return focusFirstError()
    }
    // 성공하면 서버가 /settings 로 보낸다. 돌아온 값은 오류뿐
    startTransition(async () => {
      const { fieldErrors } = await submit(input)
      setErrors(fieldErrors)
      focusFirstError()
    })
  }

  return { state, set, errors, pending, save }
}

function focusFirstError() {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>('.settings__form [aria-invalid="true"]')?.focus()
  })
}
