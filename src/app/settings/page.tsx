// 설정 (설계 5.1 /settings, Figma 18:90): 내 차 · 알림 설정 · 구독 기기 · 계정
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/common/AppHeader'
import { BottomTabs } from '@/components/common/BottomTabs'
import { SiteFooter } from '@/components/common/SiteFooter'
import { NotificationSections } from '@/components/settings/NotificationSections'
import { AccountSection, CarSection, SettingsNav } from '@/components/settings/SettingsSections'
import { signOut } from '@/server/auth/config'
import { requirePageUser } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getNotificationSettings } from '@/server/notifications/prefs'
import { getSettings } from '@/server/settings/queries'
import { deleteAccountAction, removeDeviceAction, setPrefAction } from './actions'

export const metadata: Metadata = { title: '설정 | 마이카노트' }

async function logout() {
  'use server'
  await signOut({ redirectTo: '/login' })
}

export default async function SettingsPage() {
  const userId = await requirePageUser()
  const db = getDb()
  const [s, noti] = await Promise.all([getSettings(db, userId), getNotificationSettings(db, userId)])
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
            <NotificationSections data={noti} setPref={setPrefAction} removeDevice={removeDeviceAction} />
            <AccountSection s={s} logout={logout} deleteAccount={deleteAccountAction} />
          </div>
        </div>
      </main>
      <SiteFooter />
      <BottomTabs active="settings" />
    </div>
  )
}
