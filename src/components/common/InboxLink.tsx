'use client'
// 헤더의 알림함 링크. 종 아이콘은 lucian-icons bell(26번, v2.0.13 · MIT): 안 읽은 알림이 있으면 unread(흔들림 + 점)
import Link from 'next/link'
import { useEffect } from 'react'

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'lucian-bell': { className?: string; state?: 'idle' | 'unread'; size?: number; 'aria-hidden'?: boolean }
    }
  }
}

export function InboxLink({ active, unread }: { active: boolean; unread: boolean }) {
  // 커스텀 요소 등록은 브라우저에서만 (서버 렌더링 때는 빈 자리만 잡아 둔다)
  useEffect(() => {
    import('@/vendor/lucian-icons/bell.js')
  }, [])

  return (
    <Link className={`app-header__inbox${active ? ' is-on' : ''}`} href="/notifications" aria-current={active ? 'page' : undefined}>
      <lucian-bell className="app-header__bell" state={unread ? 'unread' : 'idle'} size={16} aria-hidden />
      알림함{unread && <span className="sr-only">, 새 알림 있음</span>}
    </Link>
  )
}
