'use client'
// 설정의 "알림 설정" · "구독 기기" 절 (Figma 18:1214 켜짐 · 18:893 꺼짐과 iPhone 안내)
// 스위치는 바로 바꿔 보여 주고 저장이 실패하면 서버 값으로 돌아간다
import { useOptimistic, useState, useTransition } from 'react'
import { usePushSubscription } from '@/hooks/usePushSubscription'
import type { ActionResult, NotificationSettings } from '@/types'

type Prefs = NotificationSettings['prefs']

const KINDS: { key: Exclude<keyof Prefs, 'allOff'>; title: string; sub: string }[] = [
  { key: 'dueSoon', title: '교체 임박', sub: '교체 시기가 다가올 때' },
  { key: 'overdue', title: '교체 필요', sub: '교체 주기가 지났을 때' },
  { key: 'seasonal', title: '계절 점검', sub: '계절별 점검을 시작할 때' },
]

function Switch({ label, on, disabled, onChange }: { label: string; on: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled}
      className={`settings__switch${on ? ' is-on' : ''}`} onClick={() => onChange(!on)}>
      <span className="settings__switch-track" aria-hidden="true" />
      <span className="settings__switch-text">{on ? '켜짐' : '꺼짐'}</span>
    </button>
  )
}

export function NotificationSections({ data, setPref, removeDevice }: {
  data: NotificationSettings
  setPref: (key: string, value: boolean) => Promise<ActionResult>
  removeDevice: (id: string) => Promise<ActionResult>
}) {
  const [prefs, setOptimistic] = useOptimistic(data.prefs, (cur, patch: Partial<Prefs>) => ({ ...cur, ...patch }))
  const [, startTransition] = useTransition()
  const [message, setMessage] = useState<string | null>(null)
  const push = usePushSubscription()
  const masterOn = !prefs.allOff

  function change(key: keyof Prefs, value: boolean) {
    startTransition(async () => {
      setOptimistic({ [key]: value })
      const r = await setPref(key, value)
      setMessage(r.fieldErrors?._ ?? null)
    })
  }

  function remove(id: string, endpoint: string) {
    startTransition(async () => {
      await removeDevice(id)
      if (endpoint === push.endpoint) await push.forgetHere()
    })
  }

  async function sendTest() {
    setMessage('보내는 중…')
    const res = await fetch('/api/push/test', { method: 'POST' }).catch(() => null)
    if (!res?.ok) return setMessage('테스트 알림을 보내지 못했어요. 잠시 뒤 다시 눌러 주세요.')
    const body = (await res.json().catch(() => null)) as { sent?: number } | null
    setMessage(body?.sent ? `테스트 알림을 보냈어요 (${body.sent}대)` : '보낼 수 있는 기기가 없어요. 이 기기에서 알림 받기를 먼저 눌러 주세요.')
  }

  return (
    <>
      <section className="settings__section" id="notifications" aria-labelledby="noti-title">
        <div className="settings__section-head">
          <span className="settings__section-icon"><span className="icon icon--bell" /></span>
          <h2 className="settings__heading" id="noti-title">알림 설정</h2>
        </div>
        <div className="settings__switches">
          <div className="settings__switch-row is-master">
            <div>
              <h3 className="settings__row-title">전체 정비 알림</h3>
              <p className="settings__row-sub">끄면 새 정비 알림이 중단돼요.</p>
            </div>
            <Switch label="전체 정비 알림" on={masterOn} onChange={(on) => change('allOff', !on)} />
          </div>
          {KINDS.map((k) => (
            <div key={k.key} className={`settings__switch-row${masterOn ? '' : ' is-muted'}`}>
              <div>
                <h3 className="settings__row-title">{k.title}</h3>
                <p className="settings__row-sub">{k.sub}</p>
              </div>
              <Switch label={k.title} on={masterOn && prefs[k.key]} disabled={!masterOn} onChange={(on) => change(k.key, on)} />
            </div>
          ))}
        </div>
        <p className="settings__note"><span className="icon icon--info" />기기를 등록하지 않아도, 켜 둔 알림은 알림함에 표시돼요.</p>
      </section>

      <section className="settings__section" id="devices" aria-labelledby="devices-title">
        <div className="settings__section-head">
          <span className="settings__section-icon"><span className="icon icon--monitor" /></span>
          <h2 className="settings__heading" id="devices-title">구독 기기</h2>
          <span className="settings__count">{data.devices.length}대 등록</span>
        </div>
        {data.devices.length ? (
          <ul className="settings__devices">
            {data.devices.map((d) => (
              <li key={d.id} className="settings__device">
                <span className="settings__device-icon"><span className={`icon icon--${d.mobile ? 'phone' : 'monitor'}`} /></span>
                <div>
                  <h3 className="settings__row-title">
                    {d.label}{d.endpoint === push.endpoint && <span className="settings__this">이 기기</span>}
                  </h3>
                  <p className="settings__row-sub">{d.registered}</p>
                </div>
                <button type="button" className="settings__button" onClick={() => remove(d.id, d.endpoint)}>구독 해제</button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="settings__empty">등록된 기기가 없어요.</p>
        )}

        {push.state === 'ios-guide' && (
          <details className="settings__ios">
            <summary><span className="icon icon--info" />iPhone에서 마이카노트를 홈 화면에 추가하면 이 기기에서 알림을 받을 수 있어요.</summary>
            <p>Safari 아래쪽의 공유 버튼 → ‘홈 화면에 추가’ → 홈 화면의 마이카노트 아이콘으로 열고 ‘이 기기에서 알림 받기’를 눌러 주세요.</p>
          </details>
        )}
        {push.state === 'denied' && <p className="settings__empty">이 브라우저에서 알림이 차단돼 있어요. 사이트 설정에서 알림을 허용해 주세요.</p>}
        {push.state === 'unsupported' && <p className="settings__empty">이 브라우저는 기기 알림을 지원하지 않아요.</p>}

        <div className="settings__device-actions">
          {(push.state === 'idle' || push.state === 'working') && (
            <button type="button" className="settings__button is-plain" disabled={push.state === 'working' || !masterOn} onClick={push.subscribe}>
              <span className="icon icon--phone" />이 기기에서 알림 받기
            </button>
          )}
          <button type="button" className="button button--primary settings__test" disabled={!data.devices.length || !masterOn} onClick={sendTest}>
            <span className="icon icon--bell" />테스트 알림 보내기
          </button>
        </div>
        {(message || push.error) && <p className="settings__row-sub" role="status">{push.error ?? message}</p>}
      </section>
    </>
  )
}
