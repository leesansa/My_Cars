'use client'
// 정비 완료 기록(추가) · 정비 기록 수정 창 (Figma 10:509 · 10:862 · 13:861)
import { useState } from 'react'
import { DatePicker } from '@/components/common/DatePicker'
import { Dialog, DialogActions } from '@/components/common/Dialog'
import { Field, UnitInput } from '@/components/common/Field'
import { useDialogForm } from '@/hooks/useDialogForm'
import type { IsoDate } from '@/lib/domain/types'
import { toNumber, withCommas } from '@/lib/onboarding/form'
import { recordNotice } from '@/lib/records/notice'
import { recordMaxDate } from '@/lib/records/schema'
import type { ActionResult, RecordValue } from '@/types'

const blank = (today: IsoDate) => ({ date: today, km: '', cost: '', memo: '', oilProduct: '', oilViscosity: '', filterProduct: '' })
/** 점도 입력 추천값 (직접 적어도 된다) */
const VISCOSITIES = ['0W-16', '0W-20', '0W-30', '0W-40', '5W-20', '5W-30', '5W-40', '10W-30', '10W-40']
const orNull = (s: string) => s.trim() || null

export function RecordDialog({ open, onClose, mode, itemName, oil = false, readings, today, initial, onSubmit, onDone }: {
  open: boolean
  onClose: () => void
  mode: 'add' | 'edit'
  itemName: string
  /** 엔진오일 항목이면 오일 · 필터 제품 칸을 보인다 */
  oil?: boolean
  readings: { id: string; date: IsoDate; km: number }[]
  today: IsoDate
  initial?: RecordValue
  onSubmit: (values: RecordValue) => Promise<ActionResult>
  onDone: (result: ActionResult) => void
}) {
  const [form, setForm] = useState(() => initial
    ? { date: initial.date, km: String(initial.km), cost: initial.cost === null ? '' : String(initial.cost), memo: initial.memo ?? '',
        oilProduct: initial.oilProduct ?? '', oilViscosity: initial.oilViscosity ?? '', filterProduct: initial.filterProduct ?? '' }
    : blank(today))
  const { errors, pending, run, reset } = useDialogForm((r) => { onDone(r); close() })
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))
  function close() { reset(); setForm(initial ? form : blank(today)); onClose() }

  const km = toNumber(form.km)
  // 추가할 때만: 입력값이 실측으로도 저장되는지 미리 보여 준다 (서버와 같은 규칙)
  const notice = mode === 'add'
    ? recordNotice(readings, { date: form.date, km: Number.isNaN(km) ? Infinity : km }, today)
    : { title: '연결된 계기판 실측도 함께 고쳐요', body: '연결된 계기판 실측값도 함께 수정돼요. 수정값이 실측 기록의 순서와 맞지 않으면 연결이 해제돼요.' }
  const warn = notice.title === '정비 기록만 저장돼요'

  return (
    <Dialog
      open={open}
      onClose={close}
      title={mode === 'add' ? '정비 완료 기록' : '정비 기록 수정'}
      description={mode === 'add' ? '교체 당시 날짜와 계기판 주행거리를 입력하세요.' : '교체 당시 날짜와 계기판 주행거리를 확인하세요.'}
    >
      <form
        className="dialog__form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          run(() => onSubmit({ date: form.date, km, cost: form.cost.trim() === '' ? null : toNumber(form.cost), memo: orNull(form.memo),
            oilProduct: oil ? orNull(form.oilProduct) : null, oilViscosity: oil ? orNull(form.oilViscosity) : null, filterProduct: oil ? orNull(form.filterProduct) : null }))
        }}
      >
        <p className="dialog__chip"><span className="icon icon--wrench" />{itemName}</p>
        <div className="dialog__grid">
          <Field id="record-date" label="정비 날짜" required error={errors.date}>
            {(a) => (
              <DatePicker {...a} autoFocus today={today} max={recordMaxDate(today)} value={form.date} onChange={(date) => set({ date })} />
            )}
          </Field>
          <Field id="record-km" label="계기판 주행거리" required error={errors.km}>
            {(a) => <UnitInput {...a} unit="km" value={withCommas(form.km)} placeholder="예: 43,100" onChange={(e) => set({ km: e.target.value })} />}
          </Field>
          <Field id="record-cost" label="정비 비용" optional wide error={errors.cost}>
            {(a) => <UnitInput {...a} unit="원" value={withCommas(form.cost)} placeholder="예: 65,000" onChange={(e) => set({ cost: e.target.value })} />}
          </Field>
          {oil && (
            <>
              <Field id="record-oil-product" label="엔진오일 제품" optional error={errors.oilProduct}>
                {(a) => <input {...a} className="field__input" maxLength={100} value={form.oilProduct} placeholder="예: 모빌1 익스텐디드" onChange={(e) => set({ oilProduct: e.target.value })} />}
              </Field>
              <Field id="record-oil-viscosity" label="점도" optional error={errors.oilViscosity}>
                {(a) => (
                  <>
                    <input {...a} className="field__input" maxLength={20} list="record-viscosities" autoComplete="off" value={form.oilViscosity}
                      placeholder="예: 0W-40" onChange={(e) => set({ oilViscosity: e.target.value.toUpperCase() })} />
                    <datalist id="record-viscosities">{VISCOSITIES.map((v) => <option key={v} value={v} />)}</datalist>
                  </>
                )}
              </Field>
              <Field id="record-filter-product" label="오일필터 제품" optional wide error={errors.filterProduct}>
                {(a) => <input {...a} className="field__input" maxLength={100} value={form.filterProduct} placeholder="예: 순정 26300-35505" onChange={(e) => set({ filterProduct: e.target.value })} />}
              </Field>
            </>
          )}
          <Field id="record-memo" label="메모" optional wide error={errors.memo}>
            {(a) => (
              <textarea {...a} className="field__input field__textarea" maxLength={500} rows={3} value={form.memo}
                placeholder={oil ? '예: 오일 4L, 드레인 와셔 교체' : '예: 교체한 제품이나 작업 내용을 적어두세요.'} onChange={(e) => set({ memo: e.target.value })} />
            )}
          </Field>
        </div>
        <div className={`dialog__notice${warn ? ' is-warn' : ''}`} role="status">
          <span className="icon icon--info" />
          <span><b>{notice.title}</b>{notice.body}</span>
        </div>
        {errors._ && <p className="field__error" role="alert">{errors._}</p>}
        <DialogActions pending={pending} onCancel={close} submitLabel={mode === 'add' ? '기록 저장' : '수정 저장'} />
      </form>
    </Dialog>
  )
}
