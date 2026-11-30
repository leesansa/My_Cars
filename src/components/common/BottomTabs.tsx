// 모바일 하단 탭 (Figma 9:909). 데스크톱에서는 숨긴다(responsive.css).
// 갈 곳이 하나뿐이면 탭이 의미 없어서 그리지 않는다 — 지도 · 설정 등 페이지가 생기면 자동으로 나타남
import Link from 'next/link'
import { NAV_ITEMS, type NavKey } from '@/lib/navigation'

export function BottomTabs({ active }: { active?: NavKey }) {
  if (NAV_ITEMS.length < 2) return null
  return (
    <nav className="bottom-tabs" aria-label="주요 메뉴">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.key}
          className={`bottom-tabs__link${item.key === active ? ' is-on' : ''}`}
          href={item.href}
          aria-current={item.key === active ? 'page' : undefined}
        >
          <span className={`icon icon--${item.icon}`} />
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
