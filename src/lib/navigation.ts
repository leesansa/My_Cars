// 상단 내비 · 하단 탭이 같이 쓰는 목록 (Figma 순서: 대시보드 / 지도 / 최저가 / 소식 / 설정).
// 아직 페이지가 없는 항목은 넣지 않는다(없는 주소로 보내지 않으려고). 페이지가 생기는 계획에서 한 줄씩 추가
export type NavKey = 'dashboard' | 'map' | 'shop' | 'news' | 'settings'

export const NAV_ITEMS: { key: NavKey; href: string; label: string; icon: string }[] = [
  { key: 'dashboard', href: '/dashboard', label: '대시보드', icon: 'grid' },
  { key: 'map', href: '/map', label: '지도', icon: 'pin' },
  { key: 'shop', href: '/shop', label: '최저가', icon: 'tag' },
  { key: 'news', href: '/news', label: '소식', icon: 'news' },
  { key: 'settings', href: '/settings', label: '설정', icon: 'gear' },
]
