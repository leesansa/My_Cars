/* Lucian UX/UI Prompt #269 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#269 */
'use client'
// 회원 탈퇴 버튼 + 확인 창 (Figma 18:1214). 성공하면 서버가 로그아웃시키고 /login 으로 보낸다.
// lucian #269: 확인 문구를 그대로 따라 써야 탈퇴 버튼이 켜진다. 맞게 친 글자만큼 빨갛게 칠하고, 틀린 글자가 들어오면 칸이 흔들린다
import { useRef, useState } from 'react'
import { Dialog, DialogActions } from '@/components/common/Dialog'
import { useDialogForm } from '@/hooks/useDialogForm'
import type { ActionResult } from '@/types'

const PHRASE = '마이카노트 탈퇴'

/** 앞에서부터 맞게 친 글자 수 */
const matched = (v: string) => { let k = 0; while (k < v.length && v[k] === PHRASE[k]) k++; return k }

export function DeleteAccountButton({ onSubmit }: { onSubmit: () => Promise<ActionResult> }) {
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const { errors, pending, run } = useDialogForm(() => setOpen(false))
  const ok = matched(typed)

  function shake() {
    const el = input.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    el.classList.remove('is-shake'); void el.offsetWidth; el.classList.add('is-shake')
  }
  // 글자가 늘었는데 틀린 글자가 섞였으면 흔든다. 한글은 조합 중('ㅁ' → '마')에는 판단하지 않고 조합이 끝날 때 본다
  function change(v: string, composing: boolean) {
    if (!composing && v.length > typed.length && matched(v) < v.length) shake()
    setTyped(v)
  }
  const close = () => { setOpen(false); setTyped('') }

  return (
    <>
      <button type="button" className="settings__button is-danger" onClick={() => setOpen(true)}>탈퇴하기</button>
      <Dialog open={open} onClose={close} size="sm" title="마이카노트를 탈퇴할까요?" description="계정과 차량 관리 데이터가 영구적으로 삭제돼요.">
        <form className="dialog__form" onSubmit={(e) => { e.preventDefault(); if (typed === PHRASE) run(onSubmit) }}>
          <div className="dialog__linked">
            <b>함께 삭제되는 정보</b>
            <ul className="settings__delete-list">
              <li>차량 정보와 주행 습관</li>
              <li>정비·계기판 실측 기록</li>
              <li>알림함과 기기 구독</li>
            </ul>
          </div>
          <div className="u269">
            <p className="u269-hint" id="delete-account-hint">되돌릴 수 없어요. 확인하려면 아래 문구를 그대로 입력하세요.</p>
            <div className="u269-nm" aria-hidden="true">
              {[...PHRASE].map((ch, i) => <span key={i} className={i < ok ? 'is-ok' : undefined}>{ch}</span>)}
            </div>
            <input
              ref={input}
              className="u269-in"
              aria-label={`확인 문구 입력: ${PHRASE}`}
              aria-describedby="delete-account-hint"
              autoComplete="off"
              spellCheck={false}
              value={typed}
              onChange={(e) => change(e.target.value, (e.nativeEvent as InputEvent).isComposing)}
              onCompositionEnd={(e) => { if (matched(e.currentTarget.value) < e.currentTarget.value.length) shake() }}
              onAnimationEnd={(e) => e.currentTarget.classList.remove('is-shake')}
            />
          </div>
          {errors._ && <p className="field__error" role="alert">{errors._}</p>}
          <DialogActions pending={pending} onCancel={close} submitLabel="회원 탈퇴" danger disabled={typed !== PHRASE} />
        </form>
      </Dialog>
    </>
  )
}
