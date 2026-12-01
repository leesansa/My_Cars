'use client'
// 계기판 값 업데이트 창. Figma 에 없음 → 정비 완료 창(10:509)과 같은 모양 · 토큰으로 (사용자 결정 2026-12-01)
import { useState } from 'react'
import { Dialog, DialogActions } from '@/components/common/Dialog'
import { Field, UnitInput } from '@/components/common/Field'
import { useDialogForm } from '@/hooks/useDialogForm'
import type { IsoDate } from '@/lib/domain/types'
import { toNumber, withCommas } from '@/lib/onboarding/form'
import type { ActionResult } from '@/types'

export function OdometerDialog({ open, onClose, today, onSubmit, onDone }: {
  open: boolean
  onClose: () => void
  today: IsoDate
  onSubmit: (values: { date: IsoDate; km: number }) => Promise<ActionResult>
  onDone: (result: ActionResult) => void
}) {
  const [form, setForm] = useState({ date: today, km: '' })
  const { errors, pending, run, reset } = useDialogForm((r) => { onDone(r); close() })
  function close() { reset(); setForm({ date: today, km: '' }); onClose() }

  return (
    <Dialog open={open} onClose={close} title="계기판 값 업데이트" description="계기판에 보이는 주행거리를 입력하세요.">
      <form className="dialog__form" noValidate onSubmit={(e) => { e.preventDefault(); run(() => onSubmit({ date: form.date, km: toNumber(form.km) })) }}>
        <div className="dialog__grid">
          <Field id="odo-date" label="기준 날짜" required error={errors.date}>
            {(a) => (
              <span className="field__control">
                <input {...a} autoFocus className="field__input" type="date" max={today} value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
                <span className="icon icon--calendar field__unit" />
              </span>
            )}
          </Field>
          <Field id="odo-km" label="계기판 주행거리" required error={errors.km}>
            {(a) => <UnitInput {...a} unit="km" value={withCommas(form.km)} placeholder="예: 43,100" onChange={(e) => setForm((f) => ({ ...f, km: e.target.value }))} />}
          </Field>
        </div>
        <div className="dialog__notice" role="status">
          <span className="icon icon--info" />
          <span><b>현재 주행거리 추정을 다시 계산해요</b>입력한 값이 새 계기판 실측이 되고, 정비 시기도 이 값을 기준으로 바뀌어요.</span>
        </div>
        {errors._ && <p className="field__error" role="alert">{errors._}</p>}
        <DialogActions pending={pending} onCancel={close} submitLabel="저장" />
      </form>
    </Dialog>
  )
}
