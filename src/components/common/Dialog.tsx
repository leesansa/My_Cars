'use client'
// 공통 창 (Figma 10:698). 네이티브 <dialog> 의 showModal() 이라 포커스 가두기 · Esc 닫기 · 닫힌 뒤 포커스 복귀는 브라우저가 한다
import { type ReactNode, useEffect, useId, useRef } from 'react'

export function Dialog({ open, onClose, title, description, size = 'md', children }: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  size?: 'md' | 'sm'
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={`dialog is-${size}`}
      aria-labelledby={titleId}
      onClose={onClose}
      // 패널 바깥(어두운 배경)을 누르면 닫는다
      onClick={(e) => { if (e.target === ref.current) onClose() }}
    >
      <div className="dialog__panel">
        <header className="dialog__head">
          <div>
            <h2 className="dialog__title" id={titleId}>{title}</h2>
            {description && <p className="dialog__desc">{description}</p>}
          </div>
          <button type="button" className="dialog__close" aria-label="닫기" onClick={onClose}>
            <span className="icon icon--close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

/** 창 아래 버튼 줄 */
export function DialogActions({ pending, onCancel, submitLabel, danger, disabled }: { pending: boolean; onCancel: () => void; submitLabel: string; danger?: boolean; disabled?: boolean }) {
  return (
    <div className="dialog__actions">
      <button type="button" className="button button--secondary" onClick={onCancel} disabled={pending}>취소</button>
      <button type="submit" className={`button ${danger ? 'button--danger' : 'button--primary'}`} disabled={pending || disabled}>
        {pending ? '저장하는 중…' : submitLabel}
      </button>
    </div>
  )
}
