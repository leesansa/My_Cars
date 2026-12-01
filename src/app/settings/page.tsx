// 설정 (설계 5.1 /settings, Figma 18:90). 지금은 내 차 · 계정만, 알림 설정 · 탈퇴는 계획 5
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/common/AppHeader'
import { BottomTabs } from '@/components/common/BottomTabs'
import { SiteFooter } from '@/components/common/SiteFooter'
import { AccountSection, CarSection, SettingsNav } from '@/components/settings/SettingsSections'
import { signOut } from '@/server/auth/config'
import { requirePageUser } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getSettings } from '@/server/settings/queries'

export const metadata: Metadata = { title: '설정 | 마이카노트' }

async function logout() {
  'use server'
  await signOut({ redirectTo: '/login' })
}

export default async function SettingsPage() {
  const s = await getSettings(getDb(), await requirePageUser())
  if (!s) redirect('/onboarding')

  return (
    <div className="settings">
      <AppHeader active="settings" />
      <main className="settings__main page">
        <section className="settings__hero">
          <span className="settings__hero-icon"><span className="icon icon--gear" /></span>
          <div>
            <h1 className="settings__title">설정</h1>
            <p className="settings__lead">{s.vehicleLabel}</p>
          </div>
        </section>
        <div className="settings__layout">
          <SettingsNav />
          <div className="settings__sections">
            <CarSection s={s} />
            <AccountSection s={s} logout={logout} />
          </div>
        </div>
      </main>
      <SiteFooter />
      <BottomTabs active="settings" />
    </div>
  )
}
