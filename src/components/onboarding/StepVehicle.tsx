// 1단계: 차량 등록 (Figma 7:144). 설정의 차량 수정(Figma 18:587)은 계기판 칸 없이(withOdometer=false) 다시 쓴다
import { FUEL_TYPES, type FuelType, type IsoDate } from '@/lib/domain/types'
import { FUEL_LABELS } from '@/lib/format'
import type { FieldErrors } from '@/lib/onboarding/schema'
import type { VehicleModelOption } from '@/types'
import { Field, SelectInput, UnitInput } from '@/components/common/Field'
import { OTHER_MAKER, type WizardState, withCommas } from '@/lib/onboarding/form'

// 국산 제조사를 먼저 (설계 6.4), 나머지는 가나다순
const MAKER_ORDER = ['현대', '기아', '제네시스', '쉐보레', '르노코리아', 'KGM']

export function modelLabel(m: VehicleModelOption): string {
  return m.generation ? `${m.name} (${m.generation})` : m.name
}

export function StepVehicle({ state, set, models, today, errors, fixed, withOdometer = true }: {
  withOdometer?: boolean
  /** 오류를 고친 칸의 id (온보딩 오류 요약과 함께 초록 테두리) */
  fixed?: ReadonlySet<string>
  state: WizardState
  set: (patch: Partial<WizardState>) => void
  models: VehicleModelOption[]
  today: IsoDate
  errors: FieldErrors
}) {
  const thisYear = Number(today.slice(0, 4))
  const makers = [...new Set(models.map((m) => m.maker))].sort((a, b) => {
    const ia = MAKER_ORDER.indexOf(a), ib = MAKER_ORDER.indexOf(b)
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b, 'ko')
  })
  const other = state.maker === OTHER_MAKER
  const model = models.find((m) => m.id === state.vehicleModelId)
  const [yearFrom, yearTo] = other || !model ? [1990, thisYear + 1] : [model.yearFrom, model.yearTo ?? thisYear + 1]
  const years = Array.from({ length: yearTo - yearFrom + 1 }, (_, i) => yearTo - i)
  const fuels: readonly FuelType[] = other || !model ? FUEL_TYPES : model.fuelTypes

  return (
    <>
      <div className="onboarding__grid">
        <Field id="maker" fixed={fixed?.has('maker')} label="제조사" error={errors.vehicleModelId && !state.maker ? errors.vehicleModelId : undefined}>
          {(a) => (
            <SelectInput {...a} value={state.maker} onChange={(e) => set({ maker: e.target.value, vehicleModelId: '', modelYear: '', fuelType: '' })}>
              <option value="">선택해 주세요</option>
              {makers.map((m) => <option key={m}>{m}</option>)}
              <option value={OTHER_MAKER}>기타 (직접 입력)</option>
            </SelectInput>
          )}
        </Field>

        {other ? (
          <Field id="customModelName" fixed={fixed?.has('customModelName')} label="모델명" error={errors.customModelName ?? (state.maker ? errors.vehicleModelId : undefined)}>
            {(a) => (
              <span className="field__control">
                <input {...a} className="field__input" value={state.customModelName} maxLength={40} placeholder="예: 포니" onChange={(e) => set({ customModelName: e.target.value })} />
              </span>
            )}
          </Field>
        ) : (
          <Field id="vehicleModelId" fixed={fixed?.has('vehicleModelId')} label="모델" error={state.maker ? errors.vehicleModelId : undefined}>
            {(a) => (
              <SelectInput
                {...a}
                value={state.vehicleModelId}
                disabled={!state.maker}
                onChange={(e) => {
                  const next = models.find((m) => m.id === e.target.value)
                  // 연료가 하나뿐인 차는 미리 골라 둔다
                  set({ vehicleModelId: e.target.value, modelYear: '', fuelType: next?.fuelTypes.length === 1 ? next.fuelTypes[0] : '' })
                }}
              >
                <option value="">{state.maker ? '선택해 주세요' : '제조사를 먼저 골라 주세요'}</option>
                {models.filter((m) => m.maker === state.maker).map((m) => <option key={m.id} value={m.id}>{modelLabel(m)}</option>)}
              </SelectInput>
            )}
          </Field>
        )}

        <Field id="modelYear" fixed={fixed?.has('modelYear')} label="연식" error={errors.modelYear}>
          {(a) => (
            <SelectInput {...a} value={state.modelYear} disabled={!other && !model} onChange={(e) => set({ modelYear: e.target.value })}>
              <option value="">선택해 주세요</option>
              {years.map((y) => <option key={y} value={y}>{y}년식</option>)}
            </SelectInput>
          )}
        </Field>

        <Field id="fuelType" fixed={fixed?.has('fuelType')} label="연료" error={errors.fuelType}>
          {(a) => (
            <SelectInput {...a} value={state.fuelType} disabled={!other && !model} onChange={(e) => set({ fuelType: e.target.value as FuelType })}>
              <option value="">선택해 주세요</option>
              {fuels.map((f) => <option key={f} value={f}>{FUEL_LABELS[f]}</option>)}
            </SelectInput>
          )}
        </Field>
      </div>

      {withOdometer && note}

      <div className="onboarding__grid">
        {withOdometer && <>
        <Field id="odometerKm" fixed={fixed?.has('odometerKm')} label="계기판 주행거리" error={errors.odometerKm}>
          {(a) => <UnitInput {...a} unit="km" value={withCommas(state.odometerKm)} placeholder="예: 42,000" onChange={(e) => set({ odometerKm: e.target.value })} />}
        </Field>
        <Field id="odometerDate" fixed={fixed?.has('odometerDate')} label="주행거리 기준일" hint="기본값은 오늘이에요." error={errors.odometerDate}>
          {(a) => (
            <span className="field__control">
              <input {...a} className="field__input" type="date" max={today} value={state.odometerDate} onChange={(e) => set({ odometerDate: e.target.value })} />
              <span className="icon icon--calendar field__unit" />
            </span>
          )}
        </Field>
        </>}
        <Field id="nickname" label="차량 별명" optional wide error={errors.nickname}>
          {(a) => (
            <span className="field__control">
              <input {...a} className="field__input" value={state.nickname} maxLength={20} placeholder="예: 내 아반떼" onChange={(e) => set({ nickname: e.target.value })} />
            </span>
          )}
        </Field>
      </div>
      {!withOdometer && note}
    </>
  )
}

const note = (
  <p className="onboarding__note">
    <span className="icon icon--info" />
    목록에 없는 차종은 ‘기타’를 선택해 직접 입력할 수 있어요.
  </p>
)
