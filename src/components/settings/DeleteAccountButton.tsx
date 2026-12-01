'use client'
// 회원 탈퇴 버튼 + 확인 창 (Figma 18:1214). 성공하면 서버가 로그아웃시키고 /login 으로 보낸다
import { useState } from 'react'
import { Dialog, DialogActions } from '@/components/common/Dialog'
import { useDialogForm } from '@/hooks/useDialogForm'
import type { ActionResult } from '@/types'

export function DeleteAccountButton({ onSubmit }: { onSubmit: () => Promise<ActionResult> }) {
  const [open, setOpen] = useState(false)
  const { errors, pending, run } = useDialogForm(() => setOpen(false))
  return (
    <>
      <button type="button" className="settings__button is-danger" onClick={() => setOpen(true)}>탈퇴하기</button>
      <Dialog open={open} onClose={() => setOpen(false)} size="sm" title="마이카노트를 탈퇴할까요?" description="계정과 차량 관리 데이터가 영구적으로 삭제돼요.">
        <form className="dialog__form" onSubmit={(e) => { e.preventDefault(); run(onSubmit) }}>
          <div className="dialog__linked">
            <b>함께 삭제되는 정보</b>
            <ul className="settings__delete-list">
              <li>차량 정보와 주행 습관</li>
              <li>정비·계기판 실측 기록</li>
              <li>알림함과 기기 구독</li>
            </ul>
          </div>
          {errors._ && <p className="field__error" role="alert">{errors._}</p>}
          <DialogActions pending={pending} onCancel={() => setOpen(false)} submitLabel="회원 탈퇴" danger />
        </form>
      </Dialog>
    </>
  )
}
