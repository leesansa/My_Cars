'use client'
// 온보딩 3단계 화면 상태 (단계 · 입력값 · 오류 · 제출). 화면(OnboardingWizard)은 그리기만 한다.
// 규칙 자체는 순수 함수(lib/onboarding)에 있고, 여기는 상태를 바꾸고 포커스를 옮기는 일만
import { useState, useTransition } from 'react'
import type { IsoDate } from '@/lib/domain/types'
import { FUEL_LABELS } from '@/lib/format'
import { clearTouchedErrors, initialState, OTHER_MAKER, stepErrors, stepOfField, toInput, type WizardState } from '@/lib/onboarding/form'
import { type FieldErrors, ONBOARDING_RECORD_ITEMS } from '@/lib/onboarding/schema'
import type { VehicleModelOption } from '@/types'

export type Step = 1 | 2 | 3

export function useOnboardingForm({ models, today, submit }: {
  models: VehicleModelOption[]
  today: IsoDate
  submit: (input: unknown) => Promise<{ fieldErrors: FieldErrors }>
}) {
  const [state, setState] = useState<WizardState>(() => initialState(today))
  const [step, setStep] = useState<Step>(1)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [pending, startTransition] = useTransition()

  // 엔진오일은 전기차에 없다 (서버도 규칙으로 다시 확인한다)
  const recordCodes = ONBOARDING_RECORD_ITEMS.filter((c) => !(c === 'ENGINE_OIL' && state.fuelType === 'EV'))

  // 2단계부터 왼쪽 패널에 보이는 차량 요약
  const model = models.find((m) => m.id === state.vehicleModelId)
  const name = state.maker === OTHER_MAKER ? state.customModelName.trim() : model?.name
  const summary = step > 1 && name
    ? { title: state.nickname.trim() || name, subtitle: [model?.generation, state.modelYear, state.fuelType && FUEL_LABELS[state.fuelType]].filter(Boolean).join(' · ') }
    : null

  function set(patch: Partial<WizardState>) {
    setState((s) => ({ ...s, ...patch }))
    setErrors((e) => clearTouchedErrors(e, Object.keys(patch)))
  }

  function goNext() {
    const found = stepErrors(state, recordCodes, today, step)
    setErrors(found)
    if (Object.keys(found).length) return focusFirstError()
    setStep((s) => (s < 3 ? ((s + 1) as Step) : s))
    window.scrollTo({ top: 0 })
  }

  function goBack() {
    setErrors({})
    setStep((s) => (s > 1 ? ((s - 1) as Step) : s))
  }

  /** 제출. 건너뛰기면 기록 없이. 서버 오류는 그 칸이 있는 단계로 돌아가 보여 준다 */
  function finish(skipRecords: boolean) {
    const found = skipRecords ? {} : stepErrors(state, recordCodes, today, 3)
    setErrors(found)
    if (Object.keys(found).length) return focusFirstError()
    startTransition(async () => {
      const { fieldErrors } = await submit(toInput(state, skipRecords ? [] : recordCodes))
      setErrors(fieldErrors)
      const first = Math.min(...Object.keys(fieldErrors).map(stepOfField))
      if (Number.isFinite(first)) setStep(first as Step)
      focusFirstError()
    })
  }

  return { state, set, step, errors, pending, recordCodes, summary, goNext, goBack, finish }
}

/** 화면이 다시 그려진 뒤 첫 오류 입력칸으로 포커스 */
function focusFirstError() {
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>('.onboarding__form [aria-invalid="true"]')?.focus()
  })
}
