'use client'
// 차량 · 주행 습관 수정 (Figma 18:587). 온보딩 1 · 2단계 부품을 다시 쓴다
import Link from 'next/link'
import { StepHabit } from '@/components/onboarding/StepHabit'
import { StepVehicle } from '@/components/onboarding/StepVehicle'
import { useVehicleEditForm } from '@/hooks/useVehicleEditForm'
import type { IsoDate } from '@/lib/domain/types'
import type { WizardState } from '@/lib/onboarding/form'
import type { FieldErrors } from '@/lib/validation/fields'
import type { VehicleModelOption } from '@/types'

export function VehicleEditForm({ initial, models, today, submit }: {
  initial: WizardState
  models: VehicleModelOption[]
  today: IsoDate
  submit: (input: unknown) => Promise<{ fieldErrors: FieldErrors }>
}) {
  const { state, set, errors, pending, save } = useVehicleEditForm({ initial, today, submit })
  return (
    <form className="settings__form" noValidate onSubmit={(e) => { e.preventDefault(); save() }}>
      <div className="settings__edit-grid">
        <section className="settings__section" aria-labelledby="edit-vehicle">
          <div className="settings__section-head">
            <span className="settings__section-icon"><span className="icon icon--car" /></span>
            <h2 className="settings__heading" id="edit-vehicle">차량 정보</h2>
          </div>
          <StepVehicle state={state} set={set} models={models} today={today} errors={errors} withOdometer={false} />
        </section>
        <section className="settings__section" aria-labelledby="edit-habit">
          <div className="settings__section-head">
            <span className="settings__section-icon"><span className="icon icon--gauge" /></span>
            <h2 className="settings__heading" id="edit-habit">주행 습관</h2>
          </div>
          <StepHabit state={state} set={set} errors={errors} edit />
        </section>
      </div>
      <div className="settings__actions">
        <Link className="button button--secondary" href="/settings">취소</Link>
        <button className="button button--primary" type="submit" disabled={pending}>{pending ? '저장 중…' : '변경사항 저장'}</button>
      </div>
    </form>
  )
}
