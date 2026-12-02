'use client'
// 온보딩 3단계 화면 (Figma 7:89). 상태 · 검증 · 제출은 useOnboardingForm, 여기는 그리기만
import { useOnboardingForm } from '@/hooks/useOnboardingForm'
import type { IsoDate } from '@/lib/domain/types'
import type { FieldErrors } from '@/lib/onboarding/schema'
import type { VehicleModelOption } from '@/types'
import { ErrorSummary } from './ErrorSummary'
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
  const { state, set, step, errors, pending, recordCodes, summary, items, fixedIds, invalidIds, shake, goNext, goBack, finish, goToField } = useOnboardingForm({ models, today, submit })
  const heading = HEADINGS[step]

  return (
    <div className="onboarding__card">
      <OnboardingAside step={step} summary={summary} />
      <nav className="onboarding__tabs-wrap" aria-label="진행 단계">
        <OnboardingSteps step={step} variant="tabs" />
      </nav>

      <section className="onboarding__body" aria-labelledby="onboarding-title">
        <header className="onboarding__head">
          <p className="onboarding__eyebrow">
            <span className={`icon icon--${heading.icon}`} />
            {heading.eyebrow}
          </p>
          <h1 className="onboarding__title" id="onboarding-title">{heading.title}</h1>
          <p className="onboarding__lead">{heading.lead}</p>
        </header>

        <form
          className="onboarding__form"
          noValidate
          data-shake={shake % 2 === 0 ? 'a' : 'b'}
          data-shaking={shake > 0 || undefined}
          onSubmit={(e) => {
            e.preventDefault()
            if (step < 3) goNext()
            else finish(false)
          }}
        >
          <ErrorSummary items={items} onGo={goToField} />
          <div className="onboarding__fields">
            {step === 1 && <StepVehicle state={state} set={set} models={models} today={today} errors={errors} fixed={fixedIds} />}
            {step === 2 && <StepHabit state={state} set={set} errors={errors} fixed={fixedIds} invalid={invalidIds} />}
            {step === 3 && <StepRecords state={state} set={set} codes={recordCodes} today={today} errors={errors} fixed={fixedIds} />}
            {errors._ && <p className="field__error" role="alert">{errors._}</p>}
          </div>

          <div className="onboarding__actions">
            {step > 1 && (
              <button type="button" className="button button--secondary" onClick={goBack} disabled={pending}>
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
