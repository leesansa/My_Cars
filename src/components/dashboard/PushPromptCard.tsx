'use client'
// "정비 시기가 되면 알려드릴까요?" (Figma 9:279). 이 기기가 아직 구독 전이고 차단하지 않았을 때만 보인다.
// 권한은 사용자가 "알림 켜기"를 눌렀을 때만 묻는다 (설계 기능 차: 첫 방문 즉시 요청 금지)
import { usePushSubscription } from '@/hooks/usePushSubscription'

export function PushPromptCard() {
  const push = usePushSubscription()
  if (push.state !== 'idle' && push.state !== 'working') return null
  return (
    <section className="dashboard__push" aria-labelledby="push-title">
      <span className="dashboard__card-icon"><span className="icon icon--bell" /></span>
      <div className="dashboard__push-text">
        <h2 className="dashboard__card-title" id="push-title">정비 시기가 되면 알려드릴까요?</h2>
        <p className="dashboard__card-lead">{push.error ?? '정비 시기가 가까워지면 이 기기로 알림을 보내드려요.'}</p>
      </div>
      <button type="button" className="dashboard__push-button" disabled={push.state === 'working'} onClick={push.subscribe}>알림 켜기</button>
    </section>
  )
}
