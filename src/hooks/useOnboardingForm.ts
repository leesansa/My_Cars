'use client'
// 온보딩 3단계 화면 상태 (단계 · 입력값 · 오류 · 제출). 화면(OnboardingWizard)은 그리기만 한다.
// 규칙 자체는 순수 함수(lib/onboarding)에 있고, 여기는 상태를 바꾸고 포커스를 옮기는 일만
import { useState, useTransition } from 'react'
import type { IsoDate } from '@/lib/domain/types'
import { FUEL_LABELS } from '@/lib/format'
import { clearTouchedErrors, type ErrorTarget, errorTargets, initialState, isFieldFilled, OTHER_MAKER, stepErrors, stepOfField, toInput, type WizardState } from '@/lib/onboarding/form'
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
  // 1단계에서 "다음"을 눌렀을 때 틀렸던 칸들(오류 요약). 고친 칸은 줄을 긋고, 칸을 흔드는 신호(shake)는 누를 때마다 올린다
  const [flagged, setFlagged] = useState<ErrorTarget[]>([])
  const [shake, setShake] = useState(0)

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
    if (Object.keys(found).length) return flag(found)
    setFlagged([])
    setStep((s) => (s < 3 ? ((s + 1) as Step) : s))
    window.scrollTo({ top: 0 })
  }

  /** 틀린 칸들을 요약에 올리고 흔든 뒤 첫 칸으로 간다 */
  function flag(found: FieldErrors) {
    setFlagged(errorTargets(found, state, recordCodes))
    setShake((n) => n + 1)
    focusFirstError()
  }

  function goBack() {
    setErrors({})
    setFlagged([])
    setStep((s) => (s > 1 ? ((s - 1) as Step) : s))
  }

  /** 제출. 건너뛰기면 기록 없이. 서버 오류는 그 칸이 있는 단계로 돌아가 보여 준다 */
  function finish(skipRecords: boolean) {
    const found = skipRecords ? {} : stepErrors(state, recordCodes, today, 3)
    setErrors(found)
    if (Object.keys(found).length) return flag(found)
    startTransition(async () => {
      const { fieldErrors } = await submit(toInput(state, skipRecords ? [] : recordCodes))
      setErrors(fieldErrors)
      const first = Math.min(...Object.keys(fieldErrors).map(stepOfField))
      if (Number.isFinite(first)) setStep(first as Step)
      if (Number.isFinite(first)) setFlagged(errorTargets(Object.fromEntries(Object.entries(fieldErrors).filter(([k]) => stepOfField(k) === first)), state, recordCodes))
      focusFirstError()
    })
  }

  // 요약 항목: 더는 오류가 아니고 값이 채워졌으면 고친 것
  const wrongIds = new Set(errorTargets(errors, state, recordCodes).map((t) => t.id))
  const items = flagged.map((t) => ({ ...t, fixed: !wrongIds.has(t.id) && isFieldFilled(state, t.id) }))
  const fixedIds = new Set(items.filter((i) => i.fixed).map((i) => i.id))

  return { state, set, step, errors, pending, recordCodes, summary, items, fixedIds, invalidIds: wrongIds, shake, goNext, goBack, finish, goToField }
}

/** 그 칸이 보이는 곳까지 부드럽게 올라가 커서를 놓는다 (모션 줄이기면 바로) */
function goToField(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' })
  el.focus({ preventScroll: true })
}

/** 화면이 다시 그려진 뒤 첫 오류 입력칸으로 */
function focusFirstError() {
  requestAnimationFrame(() => {
    const first = document.querySelector<HTMLElement>('.onboarding__form [aria-invalid="true"]')
    if (first) goToField(first.id)
  })
}
