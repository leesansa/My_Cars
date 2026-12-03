'use client'
// 헤더의 알림함 링크. 종 아이콘은 lucian-icons bell(26번, v2.0.13 · MIT): 안 읽은 알림이 있으면 unread(흔들림 + 점)
import Link from 'next/link'
import { useEffect, useRef } from 'react'

declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'lucian-bell': { ref?: React.Ref<HTMLElement>; className?: string; size?: number; 'aria-hidden'?: boolean }
    }
  }
}

export function InboxLink({ active, unread }: { active: boolean; unread: boolean }) {
  const bell = useRef<HTMLElement>(null)
  // 커스텀 요소 등록은 브라우저에서만 (서버 렌더링 때는 빈 자리만 잡아 둔다)
  useEffect(() => {
    import('@/vendor/lucian-icons/bell.js')
  }, [])
  // state 는 속성으로 넘기지 않는다: React 19 는 등록된 커스텀 요소에 같은 이름의 프로퍼티가 있으면 프로퍼티로 넣는데,
  // 아이콘의 state 는 읽기 전용이라 화면을 옮길 때 오류가 난다. 속성(attribute)은 등록 전후 모두 받는다
  useEffect(() => {
    bell.current?.setAttribute('state', unread ? 'unread' : 'idle')
  }, [unread])

  return (
    <Link className={`app-header__inbox${active ? ' is-on' : ''}`} href="/notifications" aria-current={active ? 'page' : undefined}>
      <lucian-bell ref={bell} className="app-header__bell" size={16} aria-hidden />
      알림함{unread && <span className="sr-only">, 새 알림 있음</span>}
    </Link>
  )
}
