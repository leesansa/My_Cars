'use client'
// 일 평균 주행거리 보정 제안 (설계 기능 아, Figma 9:212). 제안이 있을 때만 대시보드에 나온다
import { useState, useTransition } from 'react'
import type { ActionResult, CalibrationView } from '@/types'

export function CalibrationCard({ c, apply, dismiss, demo = false }: { c: CalibrationView; apply: () => Promise<ActionResult>; dismiss: () => Promise<ActionResult>; demo?: boolean }) {
  const [pending, startTransition] = useTransition()
  const [message, setMessage] = useState<string | null>(null)
  const run = (action: () => Promise<ActionResult>) => startTransition(async () => {
    const r = await action()
    setMessage(r.fieldErrors?._ ?? r.notice ?? null)
  })

  return (
    <section className="dashboard__card is-calibration" aria-labelledby="calibration-title">
      <div className="dashboard__card-head">
        <span className="dashboard__card-icon"><span className="icon icon--gauge" /></span>
        <h2 className="dashboard__card-title" id="calibration-title">일 평균 주행거리 보정</h2>
      </div>
      <p className="dashboard__card-lead">최근 계기판 실측을 바탕으로 평균 주행거리를 다시 계산했어요.</p>
      <div className="dashboard__compare">
        <span><small>현재 설정</small><b>{c.currentDailyKm} km/일</b></span>
        <span className="icon icon--arrow-right" aria-hidden="true" />
        <span className="is-new"><small>실측 기준 제안</small><b>약 {c.suggestedDailyKm} km/일</b></span>
      </div>
      {message && <p className="dashboard__card-message" role="status">{message}</p>}
      {demo ? (
        <p className="dashboard__card-lead">내 차를 등록하면 제안을 적용할 수 있어요.</p>
      ) : (
        <div className="dashboard__card-actions">
          <button type="button" className="button button--primary" disabled={pending} onClick={() => run(apply)}>바꾸기</button>
          <button type="button" className="button button--secondary" disabled={pending} onClick={() => run(dismiss)}>그대로 두기</button>
        </div>
      )}
    </section>
  )
}
