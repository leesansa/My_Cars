// 정비 현황 대시보드 1차 (설계 기능 바, Figma 9:90). 보정 · 계절 · 알림 카드와 계기판 업데이트는 계획 4
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/common/AppHeader'
import { BottomTabs } from '@/components/common/BottomTabs'
import { SiteFooter } from '@/components/common/SiteFooter'
import { AttentionList } from '@/components/dashboard/AttentionList'
import { ItemList } from '@/components/dashboard/ItemList'
import { VehicleSummary } from '@/components/dashboard/VehicleSummary'
import { toKstDate } from '@/lib/domain/dates'
import { formatMonthDay } from '@/lib/format'
import { getUserId } from '@/server/auth/session'
import { getDashboard } from '@/server/dashboard/queries'
import { getDb } from '@/server/db/client'

export const metadata: Metadata = { title: '정비 현황 대시보드 | 마이카노트' }

export default async function DashboardPage() {
  const userId = await getUserId()
  if (!userId) redirect('/login')
  const data = await getDashboard(getDb(), userId, toKstDate(new Date()))
  if (!data) redirect('/onboarding')

  return (
    <div className="dashboard">
      <AppHeader active="dashboard" />
      <main className="dashboard__main page">
        <div className="dashboard__title-row">
          <h1 className="dashboard__title">정비 현황</h1>
          <p className="dashboard__date">{formatMonthDay(data.today)} 기준</p>
        </div>
        <VehicleSummary vehicle={data.vehicle} />
        <AttentionList items={data.attention} />
        <ItemList items={data.items} />
        <p className="dashboard__footnote">정비 주기는 참고용이며 차량 설명서와 다를 수 있어요.</p>
      </main>
      <SiteFooter />
      <BottomTabs active="dashboard" />
    </div>
  )
}
