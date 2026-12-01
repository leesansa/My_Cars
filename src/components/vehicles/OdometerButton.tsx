'use client'
// "계기판 값 업데이트" 버튼 + 창 + 저장 알림 (대시보드 차량 카드 · 기록 화면 공용)
import { useState } from 'react'
import type { IsoDate } from '@/lib/domain/types'
import type { ActionResult } from '@/types'
import { OdometerDialog } from './OdometerDialog'

export function OdometerButton({ className, today, onSubmit }: {
  className: string
  today: IsoDate
  onSubmit: (values: { date: IsoDate; km: number }) => Promise<ActionResult>
}) {
  const [open, setOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        <span className="icon icon--pencil" />계기판 값 업데이트
      </button>
      <OdometerDialog open={open} onClose={() => setOpen(false)} today={today} onSubmit={onSubmit} onDone={(r) => setNotice(r.notice ?? null)} />
      {notice && <p className="odometer-notice" role="status">{notice}</p>}
    </>
  )
}
