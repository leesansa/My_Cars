// 404 · 오류처럼 안내 한 줄과 버튼만 있는 화면 (Figma 에 없음 → 같은 토큰으로 단순하게)
import type { ReactNode } from 'react'
import { AppHeader } from './AppHeader'
import { SiteFooter } from './SiteFooter'

export function NoticeScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="notice-screen">
      <AppHeader />
      <main className="notice-screen__main page">
        <h1 className="notice-screen__title">{title}</h1>
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}
