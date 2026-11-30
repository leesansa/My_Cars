'use client'
// 온보딩 3단계 상태 관리. 단계를 넘길 때 그 단계 필드만 같은 검증 규칙(parseOnboarding)으로 확인하고,
// 마지막에 서버 액션으로 보낸다. 서버가 돌려준 오류는 그 필드가 있는 단계로 돌아가 보여 준다
import { useState, useTransition } from 'react'
import type { IsoDate } from '@/lib/domain/types'
import { FUEL_LABELS } from '@/lib/format'
import { type FieldErrors, ONBOARDING_RECORD_ITEMS, parseOnboarding } from '@/lib/onboarding/schema'
import type { VehicleModelOption } from '@/types'
import { initialState, OTHER_MAKER, stepOfField, toInput, type WizardState } from '@/lib/onboarding/form'
import { OnboardingAside, OnboardingSteps } from './OnboardingAside'
import { StepHabit } from './StepHabit'
import { StepRecords } from './StepRecords'
import { StepVehicle } from './StepVehicle'

const HEADINGS = {
  1: { eyebrow: '1/3 · 차량 등록', icon: 'car', title: '내 차를 등록해 주세요', lead: '차종과 계기판 주행거리를 입력하면 정비 주기를 계산할 수 있어요.' },
  2: { eyebrow: '2/3 · 주행 습관', icon: 'gauge', title: '평소에 얼마나 운전하세요?', lead: '평소 주행거리를 바탕으로 현재 주행거리를 추정해요.' },
  3: { eyebrow: '3/3 · 최근 정비 (선택)', icon: 'wrench', title: '최근 정비 기록을 알려주세요', lead: '기억나는 항목만 입력하세요. 정비 기록은 나중에도 추가할 수 있어요.' },
} as const

export function OnboardingWizard({ models, today, submit }: {
  models: VehicleModelOption[]
  today: IsoDate
  submit: (input: unknown) => Promise<{ fieldErrors: FieldErrors }>
}) {
  const [state, setState] = useState<WizardState>(() => initialState(today))
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [pending, startTransition] = useTransition()
  const set = (patch: Partial<WizardState>) => {
    setState((s) => ({ ...s, ...patch }))
    // 고친 칸의 오류는 바로 지운다 (차종 관련 칸은 모델 오류도, 기록은 기록 오류 전부)
    const touched = Object.keys(patch)
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) =>
      !touched.includes(k)
      && !(k === 'vehicleModelId' && touched.some((t) => ['maker', 'customModelName'].includes(t)))
      && !(k.startsWith('records') && touched.includes('records'))
      && !(k === 'dailyKm' && touched.some((t) => /commute|weekend|direct|habit/.test(t))))))
  }

  // 엔진오일은 전기차에 없다 (서버도 규칙으로 다시 확인한다)
  const recordCodes = ONBOARDING_RECORD_ITEMS.filter((c) => !(c === 'ENGINE_OIL' && state.fuelType === 'EV'))
  const model = models.find((m) => m.id === state.vehicleModelId)
  const name = state.maker === OTHER_MAKER ? state.customModelName.trim() : model?.name
  const summary = step > 1 && name
    ? { title: state.nickname.trim() || name, subtitle: [model?.generation, state.modelYear, state.fuelType && FUEL_LABELS[state.fuelType]].filter(Boolean).join(' · ') }
    : null

  function errorsFor(target: 1 | 2 | 3, input = toInput(state, recordCodes)): FieldErrors {
    const r = parseOnboarding(input, today)
    if (r.ok) return {}
    return Object.fromEntries(Object.entries(r.fieldErrors).filter(([k]) => stepOfField(k) === target))
  }

  function goNext() {
    const found = errorsFor(step)
    setErrors(found)
    if (Object.keys(found).length) return focusFirstError()
    setStep((s) => (s < 3 ? ((s + 1) as 2 | 3) : s))
    window.scrollTo({ top: 0 })
  }

  function finish(skipRecords: boolean) {
    const input = toInput(state, skipRecords ? [] : recordCodes)
    const found = skipRecords ? {} : errorsFor(3, input)
    setErrors(found)
    if (Object.keys(found).length) return focusFirstError()
    startTransition(async () => {
      const { fieldErrors } = await submit(input)
      setErrors(fieldErrors)
      const first = Math.min(...Object.keys(fieldErrors).map(stepOfField)) as 1 | 2 | 3
      if (Number.isFinite(first)) setStep(first)
      focusFirstError()
    })
  }

  return (
    <div className="onboarding__card">
      <OnboardingAside step={step} summary={summary} />
      <nav className="onboarding__tabs-wrap" aria-label="진행 단계">
        <OnboardingSteps step={step} variant="tabs" />
      </nav>

      <section className="onboarding__body" aria-labelledby="onboarding-title">
        <header className="onboarding__head">
          <p className="onboarding__eyebrow">
            <span className={`icon icon--${HEADINGS[step].icon}`} />
            {HEADINGS[step].eyebrow}
          </p>
          <h1 className="onboarding__title" id="onboarding-title">{HEADINGS[step].title}</h1>
          <p className="onboarding__lead">{HEADINGS[step].lead}</p>
        </header>

        <form
          className="onboarding__form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (step < 3) goNext()
            else finish(false)
          }}
        >
          <div className="onboarding__fields">
            {step === 1 && <StepVehicle state={state} set={set} models={models} today={today} errors={errors} />}
            {step === 2 && <StepHabit state={state} set={set} errors={errors} />}
            {step === 3 && <StepRecords state={state} set={set} codes={recordCodes} today={today} errors={errors} />}
            {errors._ && <p className="onboarding__error" role="alert">{errors._}</p>}
          </div>

          <div className="onboarding__actions">
            {step > 1 && (
              <button type="button" className="button button--secondary" onClick={() => { setErrors({}); setStep((s) => (s - 1) as 1 | 2) }} disabled={pending}>
                <span className="icon icon--arrow-left" />
                이전
              </button>
            )}
            <span className="onboarding__actions-end">
              {step === 3 && (
                <button type="button" className="button button--text" onClick={() => finish(true)} disabled={pending}>
                  건너뛰기
                </button>
              )}
              <button type="submit" className="button button--primary" disabled={pending}>
                {step < 3 ? '다음' : pending ? '저장하는 중…' : '대시보드로 이동'}
                <span className="icon icon--arrow-right" />
              </button>
            </span>
          </div>
        </form>
      </section>
    </div>
  )
}

/** 화면이 다시 그려진 뒤 첫 오류 입력칸으로 포커스 */
function focusFirstError() {
  requestAnimationFrame(() => {
    const el = document.querySelector<HTMLElement>('.onboarding__form [aria-invalid="true"]')
    el?.focus()
  })
}

