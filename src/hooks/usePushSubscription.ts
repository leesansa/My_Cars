'use client'
// 이 기기의 푸시 구독 상태 (설계 10.1). 권한 요청은 사용자가 버튼을 눌렀을 때만 한다
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export type PushState = 'checking' | 'unsupported' | 'ios-guide' | 'denied' | 'idle' | 'subscribed' | 'working'

// VAPID 공개키(base64url) → 브라우저 subscribe() 가 받는 바이트
function keyToBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

async function detect(): Promise<{ state: PushState; endpoint: string | null }> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    // 아이폰 · 아이패드 Safari 는 홈 화면에 추가한 앱에서만 푸시를 쓸 수 있다
    return { state: /iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios-guide' : 'unsupported', endpoint: null }
  }
  if (Notification.permission === 'denied') return { state: 'denied', endpoint: null }
  const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription()
  return sub ? { state: 'subscribed', endpoint: sub.endpoint } : { state: 'idle', endpoint: null }
}

export function usePushSubscription() {
  const router = useRouter()
  const [state, setState] = useState<PushState>('checking')
  const [endpoint, setEndpoint] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    detect().then((r) => {
      if (!alive) return
      setState(r.state)
      setEndpoint(r.endpoint)
    })
    return () => {
      alive = false
    }
  }, [])

  async function subscribe() {
    setState('working')
    setError(null)
    try {
      if ((await Notification.requestPermission()) !== 'granted') {
        setState('denied')
        return
      }
      const reg = await navigator.serviceWorker.register('/sw.js')
      await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '') })
      const res = await fetch('/api/push/subscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sub) })
      if (!res.ok) throw new Error(`구독을 저장하지 못했어요 (${res.status})`)
      setEndpoint(sub.endpoint)
      setState('subscribed')
      router.refresh() // 구독 기기 목록을 다시 읽는다
    } catch (e) {
      setError(e instanceof Error ? e.message : '알림을 켜지 못했어요. 잠시 뒤 다시 눌러 주세요.')
      setState('idle')
    }
  }

  /** 데모 테스트 알림: 구독은 서버에 저장하지 않고 1건만 받는다 (설계 4.4). 결과 문구를 돌려준다 */
  async function sendDemo(): Promise<string> {
    setState('working')
    try {
      if ((await Notification.requestPermission()) !== 'granted') {
        setState('denied')
        return '알림이 차단돼 있어요. 브라우저 사이트 설정에서 알림을 허용해 주세요.'
      }
      const reg = await navigator.serviceWorker.register('/sw.js')
      await navigator.serviceWorker.ready
      const sub = (await reg.pushManager.getSubscription())
        ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '') })
      const res = await fetch('/api/push/demo-test', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(sub) })
      setState('idle')
      if (res.ok) return '테스트 알림을 보냈어요. 잠시 뒤 이 기기에 도착해요.'
      return ((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? '테스트 알림을 보내지 못했어요.'
    } catch {
      setState('idle')
      return '테스트 알림을 보내지 못했어요. 잠시 뒤 다시 눌러 주세요.'
    }
  }

  /** 이 기기 구독을 서버에서 지웠을 때 브라우저 쪽도 해제한다 */
  async function forgetHere() {
    const sub = await (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription()
    await sub?.unsubscribe()
    setEndpoint(null)
    setState('idle')
  }

  return { state, endpoint, error, subscribe, sendDemo, forgetHere }
}
