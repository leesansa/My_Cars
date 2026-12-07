// 설정 (설계 5.1 /settings, Figma 18:90): 내 차 · 알림 설정 · 구독 기기 · 지도 북마크(Figma 없음) · 계정
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { PageLayout } from '@/components/common/PageLayout'
import { NotificationSections } from '@/components/settings/NotificationSections'
import { AccountSection, BookmarkSection, CarSection, SettingsNav } from '@/components/settings/SettingsSections'
import { requireRealPageUser } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getSettingsPage } from '@/server/settings/queries'
import { deleteAccountAction, logoutAction, removeBookmarkAction, removeDeviceAction, setPrefAction } from './actions'

export const metadata: Metadata = { title: '설정 | 마이카노트' }

export default async function SettingsPage() {
  const userId = await requireRealPageUser()
  const page = await getSettingsPage(getDb(), userId)
  if (!page) redirect('/onboarding')
  const { settings: s, notifications: noti, bookmarks } = page

  return (
    <PageLayout className="settings" active="settings">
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
            <BookmarkSection bookmarks={bookmarks} remove={removeBookmarkAction} />
            <AccountSection s={s} logout={logoutAction} deleteAccount={deleteAccountAction} />
          </div>
        </div>
      </main>
    </PageLayout>
  )
}
