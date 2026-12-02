// 2단계: 주행 습관 — 계산기 또는 직접 입력 (Figma 7:443 · 7:723, 설계 4.1 다).
// 설정의 차량 수정(Figma 18:587, edit)은 직접 입력이 먼저이고 결과를 월 평균 한 줄로 보여 준다
import { isValidDailyKm, monthlyFromDaily } from '@/lib/domain/odometer'
import { formatKm } from '@/lib/format'
import type { FieldErrors } from '@/lib/onboarding/schema'
import { Field, SelectInput, UnitInput } from '@/components/common/Field'
import { dailyKmOf, type WizardState } from '@/lib/onboarding/form'

const HABIT_MODES = [['calc', '주행 습관 계산기'], ['direct', '직접 입력']] as const

export function StepHabit({ state, set, errors, fixed, invalid, edit = false }: {
  state: WizardState
  set: (patch: Partial<WizardState>) => void
  errors: FieldErrors
  /** 온보딩 오류 요약과 함께 쓰는 칸 표시: 고친 칸 · (문구 없이) 틀린 칸의 id */
  fixed?: ReadonlySet<string>
  invalid?: ReadonlySet<string>
  edit?: boolean
}) {
  const daily = dailyKmOf(state)
  const valid = isValidDailyKm(daily)

  return (
    <>
      <fieldset className="onboarding__group">
        <legend className="onboarding__subhead">입력 방법</legend>
        <div className="onboarding__choices">
          {(edit ? HABIT_MODES.toReversed() : HABIT_MODES).map(([mode, label]) => (
            <label key={mode} className={`onboarding__choice${state.habitMode === mode ? ' is-on' : ''}`}>
              <input type="radio" name="habitMode" value={mode} checked={state.habitMode === mode} onChange={() => set({ habitMode: mode })} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {state.habitMode === 'calc' ? (
        <section className="onboarding__group" aria-labelledby="habit-calc">
          <h3 className="onboarding__subhead" id="habit-calc">평소 주행 습관</h3>
          <div className="onboarding__grid is-three">
            <Field id="commuteOneWayKm" fixed={fixed?.has('commuteOneWayKm')} invalid={invalid?.has('commuteOneWayKm')} label="출퇴근 편도 거리">
              {(a) => <UnitInput {...a} unit="km" value={state.commuteOneWayKm} placeholder="예: 18" onChange={(e) => set({ commuteOneWayKm: e.target.value })} />}
            </Field>
            <Field id="commuteDaysPerWeek" fixed={fixed?.has('commuteDaysPerWeek')} invalid={invalid?.has('commuteDaysPerWeek')} label="주당 출근 일수">
              {(a) => <UnitInput {...a} unit="일" value={state.commuteDaysPerWeek} placeholder="예: 5" onChange={(e) => set({ commuteDaysPerWeek: e.target.value })} />}
            </Field>
            <Field id="weekendTotalKm" fixed={fixed?.has('weekendTotalKm')} invalid={invalid?.has('weekendTotalKm')} label="주말 이틀 주행거리" wide>
              {(a) => <UnitInput {...a} unit="km" value={state.weekendTotalKm} placeholder="예: 40" onChange={(e) => set({ weekendTotalKm: e.target.value })} />}
            </Field>
          </div>
        </section>
      ) : (
        <section className="onboarding__group" aria-labelledby="habit-direct">
          <h3 className="onboarding__subhead" id="habit-direct">평균 주행거리 입력</h3>
          <div className="onboarding__grid">
            <Field id="directBasis" label="입력 기준" hint="일 평균과 월 평균 중 선택할 수 있어요.">
              {(a) => (
                <SelectInput {...a} value={state.directBasis} onChange={(e) => set({ directBasis: e.target.value as 'daily' | 'monthly' })}>
                  <option value="daily">일 평균</option>
                  <option value="monthly">월 평균</option>
                </SelectInput>
              )}
            </Field>
            <Field id="directKm" fixed={fixed?.has('directKm')} invalid={invalid?.has('directKm')} label="주행거리">
              {(a) => <UnitInput {...a} unit="km" value={state.directKm} placeholder={state.directBasis === 'daily' ? '예: 31' : '예: 940'} onChange={(e) => set({ directKm: e.target.value })} />}
            </Field>
          </div>
        </section>
      )}

      {edit ? (
        <p className="onboarding__monthly" aria-live="polite">
          예상 월 평균 주행거리 {Number.isNaN(daily) ? '—' : `약 ${formatKm(monthlyFromDaily(daily))} km`}
        </p>
      ) : (
      <section className="onboarding__result" aria-labelledby="habit-result" aria-live="polite">
        <h3 className="onboarding__result-title" id="habit-result">계산 결과</h3>
        <dl className="onboarding__result-row">
          <div>
            <dt>일 평균</dt>
            <dd>{Number.isNaN(daily) ? '—' : <>약 {formatKm(daily)} <small>km</small></>}</dd>
          </div>
          <div>
            <dt>월 평균</dt>
            <dd>{Number.isNaN(daily) ? '—' : <>약 {formatKm(monthlyFromDaily(daily))} <small>km</small></>}</dd>
          </div>
        </dl>
      </section>
      )}

      {(errors.dailyKm || (!Number.isNaN(daily) && !valid)) && (
        <p className="field__error" role="alert">
          {errors.dailyKm ?? '일 평균은 1~500km 사이로 입력해 주세요'}
        </p>
      )}
      <p className="onboarding__note">
        <span className="icon icon--info" />
        일 평균 주행거리는 1~500km 범위로 입력할 수 있어요.
      </p>
    </>
  )
}
