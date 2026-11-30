// 온보딩: 차량 등록 → 주행 습관 → 최근 정비(선택) 3단계 (설계 5.3, Figma 7:89)
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/common/AppHeader'
import { SiteFooter } from '@/components/common/SiteFooter'
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard'
import { toKstDate } from '@/lib/domain/dates'
import { getUserId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getUserVehicle, listVehicleModels } from '@/server/vehicles/queries'
import { submitOnboarding } from './actions'

export const metadata: Metadata = { title: '차량 온보딩 | 마이카노트' }

export default async function OnboardingPage() {
  const userId = await getUserId()
  if (!userId) redirect('/login')
  const db = getDb()
  if (await getUserVehicle(db, userId)) redirect('/dashboard')
  const models = await listVehicleModels(db)

  return (
    <div className="onboarding">
      <AppHeader variant="onboarding" />
      <main className="onboarding__main">
        <OnboardingWizard models={models} today={toKstDate(new Date())} submit={submitOnboarding} />
      </main>
      <SiteFooter />
    </div>
  )
}
