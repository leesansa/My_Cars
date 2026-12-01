// 정비 항목 상세 (설계 기능 사, Figma 10:90). 정비소 · 최저가 연결은 지도 · 최저가 화면이 생기면(계획 5 · 6)
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AppHeader } from '@/components/common/AppHeader'
import { BottomTabs } from '@/components/common/BottomTabs'
import { SiteFooter } from '@/components/common/SiteFooter'
import { BasisCard } from '@/components/maintenance/BasisCard'
import { DueCard } from '@/components/maintenance/DueCard'
import { PlaceLinks } from '@/components/maintenance/PlaceLinks'
import { CompleteButton, RecordTable } from '@/components/maintenance/RecordPanel'
import { toKstDate } from '@/lib/domain/dates'
import { requirePageUser } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getItemDetail } from '@/server/maintenance/queries'
import { updateRecordAction } from '@/app/records/actions'
import { addRecordAction } from './actions'

export const metadata: Metadata = { title: '정비 항목 상세 | 마이카노트' }

export default async function MaintenancePage({ params }: { params: Promise<{ itemCode: string }> }) {
  const { itemCode } = await params
  const userId = await requirePageUser()
  const today = toKstDate(new Date())
  const d = await getItemDetail(getDb(), userId, itemCode, today)
  if (!d) notFound()

  return (
    <div className="maintenance">
      <AppHeader active="dashboard" />
      <main className="maintenance__main page">
        <Link className="maintenance__back" href="/dashboard"><span className="icon icon--arrow-left" />대시보드</Link>
        <div className="maintenance__title-row">
          <div>
            <h1 className="maintenance__title">{d.name}</h1>
            <p className="maintenance__sub">{d.vehicleLabel}</p>
          </div>
          <CompleteButton d={d} today={today} add={addRecordAction.bind(null, itemCode)} />
        </div>
        <div className="maintenance__cards">
          <DueCard d={d} />
          <BasisCard d={d} />
        </div>
        <PlaceLinks d={d} />
        <section className="maintenance__about" aria-labelledby="about-title">
          <h2 className="maintenance__heading" id="about-title">왜 교체하나요?</h2>
          <p>{d.description}</p>
        </section>
        <RecordTable d={d} today={today} update={updateRecordAction} />
        <p className="maintenance__footnote">정비 주기는 참고용이며 차량 설명서와 다를 수 있어요.</p>
      </main>
      <SiteFooter />
      <BottomTabs active="dashboard" />
    </div>
  )
}
