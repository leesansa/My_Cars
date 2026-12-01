// 화면 맨 위 바 (Figma 대시보드 9:92 · 온보딩 7:92). app = 내비 있음, onboarding = 오른쪽에 "차량 설정" 글자만
import Link from 'next/link'
import { NAV_ITEMS, type NavKey } from '@/lib/navigation'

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
        <Link className={`app-header__inbox${active === 'notifications' ? ' is-on' : ''}`} href="/notifications" aria-current={active === 'notifications' ? 'page' : undefined}>
          <span className="icon icon--bell" />알림함
        </Link>
      )}
    </header>
  )
}
