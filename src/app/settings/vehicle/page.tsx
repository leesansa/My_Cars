// 차량 · 주행 습관 수정 (설계 5.1 /settings/vehicle, Figma 18:587)
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/common/AppHeader'
import { BottomTabs } from '@/components/common/BottomTabs'
import { SiteFooter } from '@/components/common/SiteFooter'
import { VehicleEditForm } from '@/components/settings/VehicleEditForm'
import { toKstDate } from '@/lib/domain/dates'
import { stateFromVehicle } from '@/lib/onboarding/form'
import { requirePageUser } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getUserVehicle, listVehicleModels } from '@/server/vehicles/queries'
import { updateVehicleAction } from './actions'

export const metadata: Metadata = { title: '차량·주행 습관 수정 | 마이카노트' }

export default async function VehicleEditPage() {
  const userId = await requirePageUser()
  const db = getDb()
  const [vehicle, models] = await Promise.all([getUserVehicle(db, userId), listVehicleModels(db)])
  if (!vehicle) redirect('/onboarding')
  const today = toKstDate(new Date())

  return (
    <div className="settings">
      <AppHeader active="settings" />
      <main className="settings__main page">
        <Link className="maintenance__back" href="/settings"><span className="icon icon--arrow-left" />설정</Link>
        <div>
          <h1 className="settings__page-title">차량·주행 습관 수정</h1>
          <p className="settings__page-lead">차량이나 평소 주행거리가 달라졌다면 정보를 업데이트하세요.</p>
        </div>
        <VehicleEditForm initial={stateFromVehicle(vehicle, models, today)} models={models} today={today} submit={updateVehicleAction} />
      </main>
      <SiteFooter />
      <BottomTabs active="settings" />
    </div>
  )
}
