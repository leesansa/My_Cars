// 화면 맨 위 바 (Figma 대시보드 9:92 · 온보딩 7:92). app = 내비 있음, onboarding = 오른쪽에 "차량 설정" 글자만
import Link from 'next/link'
import { unstable_rethrow } from 'next/navigation'
import { Suspense } from 'react'
import { NAV_ITEMS, type NavKey } from '@/lib/navigation'
import { getUserId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { countUnread } from '@/server/notifications/queries'
import { InboxLink } from './InboxLink'

export function AppHeader({ variant = 'app', active }: { variant?: 'app' | 'onboarding'; active?: NavKey | 'notifications' }) {
  return (
    <header className="app-header">
      <Link className="app-header__brand" href={variant === 'app' ? '/dashboard' : '/'}>
        <span className="app-header__mark">
          <span className="icon icon--brand" />
        </span>
        마이카노트
      </Link>

      {variant === 'app' ? (
        <nav className="app-header__nav" aria-label="주요 메뉴">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.key}
              className={`app-header__link${item.key === active ? ' is-on' : ''}`}
              href={item.href}
              aria-current={item.key === active ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      ) : (
        <span className="app-header__context">차량 설정</span>
      )}

      {variant === 'app' && (
        <Suspense fallback={<InboxLink active={active === 'notifications'} unread={false} />}>
          <InboxWithUnread active={active === 'notifications'} />
        </Suspense>
      )}
    </header>
  )
}

// 안 읽은 알림 여부만 따로 읽는다. 실패해도 헤더 때문에 화면이 깨지지 않게 종만 기본 모양으로
async function InboxWithUnread({ active }: { active: boolean }) {
  let unread = false
  try {
    const userId = await getUserId()
    unread = userId ? (await countUnread(getDb(), userId)) > 0 : false
  } catch (e) {
    unstable_rethrow(e) // 동적 렌더링 신호 같은 Next 내부 오류는 삼키지 않는다
    console.error('헤더 안 읽은 알림 수 조회 실패', e)
  }
  return <InboxLink active={active} unread={unread} />
}
