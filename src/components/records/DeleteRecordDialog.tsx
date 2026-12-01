'use client'
// 정비 기록 삭제 확인 창 (Figma 13:1225)
import { Dialog, DialogActions } from '@/components/common/Dialog'
import { useDialogForm } from '@/hooks/useDialogForm'
import type { ActionResult } from '@/types'

export function DeleteRecordDialog({ open, onClose, title, linkedReading, onSubmit, onDone }: {
  open: boolean
  onClose: () => void
  /** '엔진오일·오일필터 교체' */
  title: string
  linkedReading: string | null
  onSubmit: () => Promise<ActionResult>
  onDone: (result: ActionResult) => void
}) {
  const { errors, pending, run } = useDialogForm((r) => { onDone(r); onClose() })
  return (
    <Dialog open={open} onClose={onClose} size="sm" title="이 정비 기록을 삭제할까요?" description={`${title} 기록을 삭제하면 다음 교체 시기가 다시 계산돼요.`}>
      <form className="dialog__form" onSubmit={(e) => { e.preventDefault(); run(onSubmit) }}>
        {linkedReading && (
          <div className="dialog__linked">
            <b>함께 삭제되는 계기판 실측</b>
            <span>{linkedReading}</span>
          </div>
        )}
        {errors._ && <p className="field__error" role="alert">{errors._}</p>}
        <DialogActions pending={pending} onCancel={onClose} submitLabel="기록 삭제" danger />
      </form>
    </Dialog>
  )
}
