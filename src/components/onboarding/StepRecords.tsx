// 3단계: 최근 정비 (선택) — 항목마다 "기억 안 남 / 기록 입력" (Figma 7:990, 설계 5.3)
import type { IsoDate } from '@/lib/domain/types'
import type { FieldErrors } from '@/lib/onboarding/schema'
import { Field, UnitInput } from '@/components/common/Field'
import { RECORD_LABELS, type RecordCode, type WizardState, withCommas } from '@/lib/onboarding/form'

export function StepRecords({ state, set, codes, today, errors, fixed }: {
  state: WizardState
  set: (patch: Partial<WizardState>) => void
  codes: readonly RecordCode[]
  today: IsoDate
  errors: FieldErrors
  /** 오류를 고친 칸의 id (온보딩 오류 요약과 함께 초록 테두리) */
  fixed?: ReadonlySet<string>
}) {
  const update = (code: RecordCode, patch: Partial<WizardState['records'][RecordCode]>) =>
    set({ records: { ...state.records, [code]: { ...state.records[code], ...patch } } })
  // 서버 오류 경로는 "제출한 기록 순서"(records.0 …) — 입력을 고른 항목만 순서대로 들어간다
  const submitted = codes.filter((c) => state.records[c].mode === 'input')
  const errorOf = (code: RecordCode, field: string) => {
    const i = submitted.indexOf(code)
    return i < 0 ? undefined : errors[`records.${i}.${field}`]
  }

  return (
    <ul className="onboarding__records">
      {codes.map((code) => {
        const r = state.records[code]
        const on = r.mode === 'input'
        return (
          <li key={code} className={`onboarding__record${on ? ' is-on' : ''}`}>
            <fieldset className="onboarding__record-head">
              <legend className="onboarding__record-name">{RECORD_LABELS[code]}</legend>
              <div className="onboarding__record-modes">
                {([['none', '기억 안 남'], ['input', '기록 입력']] as const).map(([mode, label]) => (
                  <label key={mode} className={`onboarding__record-mode${r.mode === mode ? ' is-on' : ''}`}>
                    <input type="radio" name={`record-${code}`} checked={r.mode === mode} onChange={() => update(code, { mode })} />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            {on && (
              <div className="onboarding__grid">
                <Field id={`${code}-month`} fixed={fixed?.has(`${code}-month`)} label="마지막 교체 월" error={errorOf(code, 'month') ?? errorOf(code, 'itemCode')}>
                  {(a) => (
                    <span className="field__control">
                      <input {...a} className="field__input" type="month" max={today.slice(0, 7)} value={r.month} onChange={(e) => update(code, { month: e.target.value })} />
                      <span className="icon icon--calendar field__unit" />
                    </span>
                  )}
                </Field>
                <Field id={`${code}-km`} fixed={fixed?.has(`${code}-km`)} label="교체 당시 주행거리" error={errorOf(code, 'km')}>
                  {(a) => <UnitInput {...a} unit="km" value={withCommas(r.km)} placeholder="예: 32,000" onChange={(e) => update(code, { km: e.target.value })} />}
                </Field>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
