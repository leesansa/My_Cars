import type { Metadata } from 'next'
import { Noto_Sans_KR } from 'next/font/google'
import { ToastRegion } from '@/components/common/Toast'
// 순서 중요: 토큰 → 리셋 → 기본값 → 공통 → 화면별 → 반응형
import '@/styles/variables.css'
import '@/styles/reset.css'
import '@/styles/globals.css'
import '@/styles/common.css'
import '@/styles/login.css'
import '@/styles/landing.css'
import '@/styles/onboarding.css'
import '@/styles/dashboard.css'
import '@/styles/dialog.css'
import '@/styles/maintenance.css'
import '@/styles/records.css'
import '@/styles/settings.css'
import '@/styles/notifications.css'
import '@/styles/privacy.css'
import '@/styles/map.css'
import '@/styles/shop.css'
import '@/styles/news.css'
import '@/styles/toast.css'
import '@/styles/date-picker.css'
import '@/styles/responsive.css'

// Figma 글꼴. 한글 글리프가 커서 미리 받지 않고(preload: false) 필요한 조각만 받는다
const notoSansKr = Noto_Sans_KR({
  weight: ['400', '500', '700'],
  variable: '--font-noto-kr',
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  title: '마이카노트 — 내 차 맞춤 정비 알림',
  description: '내 차와 주행 습관에 맞춰 정비 시기를 계산하고 알려주는 서비스',
  // PWA: 아이폰은 홈 화면에 추가해야 푸시를 받을 수 있음
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/icon.svg' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={notoSansKr.variable}>
      <body>
        {children}
        <ToastRegion />
      </body>
    </html>
  )
}
