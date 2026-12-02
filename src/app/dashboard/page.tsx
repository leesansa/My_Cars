// 정비 현황 대시보드 (설계 기능 바, Figma 9:90)
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { PageLayout } from '@/components/common/PageLayout'
import { AttentionList } from '@/components/dashboard/AttentionList'
import { CalibrationCard } from '@/components/dashboard/CalibrationCard'
import { ItemList } from '@/components/dashboard/ItemList'
import { DemoPushCard, PushPromptCard } from '@/components/dashboard/PushPromptCard'
import { SeasonalCard } from '@/components/dashboard/SeasonalCard'
import { VehicleSummary } from '@/components/dashboard/VehicleSummary'
import { OdometerButton } from '@/components/vehicles/OdometerButton'
import { toKstDate } from '@/lib/domain/dates'
import { formatMonthDay } from '@/lib/format'
import { requirePageUser } from '@/server/auth/session'
import { getDashboard } from '@/server/dashboard/queries'
import { getDb } from '@/server/db/client'
import { isDemoUser } from '@/server/demo/user'
import { addReadingAction } from '../records/actions'
import { applyCalibrationAction, dismissCalibrationAction, setSeasonalCheckAction } from './actions'

export const metadata: Metadata = { title: '정비 현황 대시보드 | 마이카노트' }

export default async function DashboardPage() {
  const userId = await requirePageUser()
  const data = await getDashboard(getDb(), userId, toKstDate(new Date()))
  if (!data) redirect('/onboarding')
  const demo = isDemoUser(userId)

  return (
    <PageLayout className="dashboard" active="dashboard">
      <main className="dashboard__main page">
        <div className="dashboard__title-row">
          <h1 className="dashboard__title">정비 현황</h1>
          <p className="dashboard__date">{formatMonthDay(data.today)} 기준</p>
        </div>
        {demo && <p className="dashboard__demo"><span className="icon icon--info" />데모 모드 · 예시 차량을 둘러보고 테스트 알림을 받아볼 수 있어요.</p>}
        <VehicleSummary vehicle={data.vehicle}>
          <OdometerButton className="records__odo-button" today={data.today} onSubmit={addReadingAction} />
        </VehicleSummary>
        <AttentionList items={data.attention} />
        <div className="dashboard__cards">
          {data.calibration && <CalibrationCard c={data.calibration} apply={applyCalibrationAction} dismiss={dismissCalibrationAction} demo={demo} />}
          <SeasonalCard s={data.seasonal} setCheck={setSeasonalCheckAction} demo={demo} />
        </div>
        {demo ? <DemoPushCard /> : <PushPromptCard />}
        <ItemList items={data.items} />
        <p className="dashboard__footnote">정비 주기는 참고용이며 차량 설명서와 다를 수 있어요.</p>
      </main>
    </PageLayout>
  )
}
