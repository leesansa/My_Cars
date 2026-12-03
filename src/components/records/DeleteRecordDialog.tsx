/* Lucian UX/UI Prompt #436 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#436 */
'use client'
// 정비 기록 삭제 확인 창 (Figma 13:1225 → lucian #436 모양). 삭제를 누르면 서버 삭제와 함께 휴지통 뚜껑이 열리고 문서가 들어간다.
// 성공하면 모션이 끝난 뒤 창이 가라앉으며 닫히고, 실패하면 오류를 보여 주고 다시 누를 수 있다.
// 네이티브 <dialog> showModal() 이라 포커스 가두기 · 닫힌 뒤 포커스 복귀는 브라우저가 한다
import { useEffect, useId, useRef, useState } from 'react'
import { useDialogForm } from '@/hooks/useDialogForm'
import type { ActionResult } from '@/types'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function DeleteRecordDialog({ open, onClose, title, linkedReading, onSubmit, onDone }: {
  open: boolean
  onClose: () => void
  /** '엔진오일·오일필터 교체' */
  title: string
  linkedReading: string | null
  onSubmit: () => Promise<ActionResult>
  onDone: (result: ActionResult) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [phase, setPhase] = useState<'idle' | 'del' | 'gone'>('idle')
  const startedAt = useRef(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const { errors, run } = useDialogForm((r) => {
    // 휴지통 모션(원본 1350ms)이 끝난 뒤 창이 가라앉고(320ms) 닫힌다
    const rm = reduced()
    const wait = Math.max(0, (rm ? 200 : 1350) - (Date.now() - startedAt.current))
    timers.current.push(setTimeout(() => {
      setPhase('gone')
      timers.current.push(setTimeout(() => { onDone(r); onClose() }, rm ? 0 : 320))
    }, wait))
  })
  const busy = phase !== 'idle'

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) {
      d.classList.add('is-pre')
      d.showModal()
      void d.offsetWidth
      d.classList.remove('is-pre')
    }
    if (!open && d.open) d.close()
  }, [open])

  function submit() {
    if (busy) return
    startedAt.current = Date.now()
    setPhase('del')
    run(async () => {
      let r: ActionResult
      try {
        r = await onSubmit()
      } catch {
        r = { fieldErrors: { _: '삭제하지 못했어요. 연결을 확인하고 다시 시도해 주세요.' } }
      }
      // 서버가 오류를 돌려주면(데모 · 실패) 모션을 되돌리고 다시 누를 수 있게
      if (r.fieldErrors && Object.keys(r.fieldErrors).length) setPhase('idle')
      return r
    })
  }

  return (
    <dialog
      ref={ref}
      className={`u436${phase === 'del' ? ' is-del' : ''}${phase === 'gone' ? ' is-del is-gone' : ''}`}
      role="alertdialog"
      aria-labelledby={`${uid}t`}
      aria-describedby={`${uid}p`}
      // 지우는 중에는 Esc 로 닫지 않는다
      onCancel={(e) => { if (busy) e.preventDefault() }}
      // Esc 를 여러 번 누르면 브라우저가 막기를 무시하고 닫을 수 있어, 지우는 중이면 다시 연다
      onClose={() => { if (busy && phase !== 'gone') ref.current?.showModal(); else onClose() }}
      onClick={(e) => { if (e.target === ref.current && !busy) onClose() }}
    >
      <form className="u436-d" onSubmit={(e) => { e.preventDefault(); submit() }}>
        <div className="u436-ic" aria-hidden="true">
          <svg viewBox="0 0 32 32">
            <defs><clipPath id={`${uid}c`}><rect x="-10" y="-30" width="52" height="40.5" /></clipPath></defs>
            <g clipPath={`url(#${uid}c)`}>
              <g className="doc"><path d="M12.5 -1.5h5l3 3v8h-8z" /><path d="M14.5 3.5h3.5M14.5 6h3.5" strokeWidth="1.2" /></g>
            </g>
            <g className="lid"><path d="M5.5 9.5h21" /><path d="M12.5 9V7a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 19.5 7v2" /></g>
            <g className="bd"><path d="M8 10.5l1.3 14.6a2.4 2.4 0 0 0 2.4 2.2h8.6a2.4 2.4 0 0 0 2.4-2.2L24 10.5" /><path d="M13.5 15v7.5M18.5 15v7.5" /></g>
          </svg>
        </div>
        <h2 id={`${uid}t`}>이 정비 기록을 삭제할까요?</h2>
        <p id={`${uid}p`}>{title} 기록을 삭제하면 다음 교체 시기가 다시 계산돼요.</p>
        {linkedReading && (
          <div className="u436-ln">
            <b>함께 삭제되는 계기판 실측</b>
            <span>{linkedReading}</span>
          </div>
        )}
        {errors._ && <p className="field__error" role="alert">{errors._}</p>}
        <div className="u436-bs">
          <button type="button" className="u436-no" aria-disabled={busy || undefined} onClick={() => { if (!busy) onClose() }}>취소</button>
          <button type="submit" className="u436-ok" aria-disabled={busy || undefined}>기록 삭제</button>
        </div>
      </form>
    </dialog>
  )
}
