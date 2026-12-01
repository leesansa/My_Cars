// 정비 · 실측 기록 타임라인 (설계 5.1 /records, Figma 13:90). 필터는 주소의 ?type= (전체 · 정비 · 계기판 실측)
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AppHeader } from '@/components/common/AppHeader'
import { BottomTabs } from '@/components/common/BottomTabs'
import { SiteFooter } from '@/components/common/SiteFooter'
import { Timeline } from '@/components/records/Timeline'
import { OdometerButton } from '@/components/vehicles/OdometerButton'
import { toKstDate } from '@/lib/domain/dates'
import type { TimelineFilter } from '@/types'
import { requirePageUser } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { getTimeline } from '@/server/records/queries'
import { addReadingAction, deleteRecordAction, updateRecordAction } from './actions'

export const metadata: Metadata = { title: '정비·실측 기록 | 마이카노트' }

const FILTERS: { key: TimelineFilter; label: string; icon: string }[] = [
  { key: 'all', label: '전체', icon: 'grid' },
  { key: 'maintenance', label: '정비', icon: 'wrench' },
  { key: 'odometer', label: '계기판 실측', icon: 'gauge' },
]

export default async function RecordsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams
  const filter = FILTERS.find((f) => f.key === type)?.key ?? 'all'
  const userId = await requirePageUser()
  const data = await getTimeline(getDb(), userId, filter)
  if (!data) redirect('/onboarding')
  const [title, subtitle] = [data.vehicleLabel.split(' · ')[0], data.vehicleLabel.split(' · ').slice(1).join(' · ')]

  return (
    <div className="records">
      <AppHeader active="dashboard" />
      <main className="records__main page">
        <Link className="maintenance__back" href="/dashboard"><span className="icon icon--arrow-left" />대시보드</Link>
        <div>
          <h1 className="records__title-main">정비·실측 기록</h1>
          <p className="records__lead">정비 이력과 직접 입력한 계기판 주행거리를 날짜순으로 확인하세요.</p>
        </div>

        <section className="records__car" aria-label="차량과 최신 계기판 실측">
          <div className="records__car-name">
            <span className="records__car-icon"><span className="icon icon--car" /></span>
            <span><b>{title}</b><small>{subtitle}</small></span>
          </div>
          <div className="records__car-odo">
            <small>최근 계기판 실측</small>
            <b>{data.latestReading.km}</b>
            <small>{data.latestReading.note}</small>
          </div>
          <OdometerButton className="records__odo-button" today={toKstDate(new Date())} onSubmit={addReadingAction} />
        </section>

        <section className="records__panel" aria-labelledby="timeline-title">
          <div className="records__panel-head">
            <h2 className="records__heading" id="timeline-title">기록 타임라인</h2>
            <span className="records__count">{data.count}개 기록</span>
          </div>
          <nav className="records__filters" aria-label="기록 종류">
            {FILTERS.map((f) => (
              <Link key={f.key} href={f.key === 'all' ? '/records' : `/records?type=${f.key}`}
                className={`records__filter${f.key === filter ? ' is-on' : ''}`} aria-current={f.key === filter ? 'page' : undefined}>
                <span className={`icon icon--${f.icon}`} />{f.label}
              </Link>
            ))}
          </nav>
          <Timeline data={data} today={toKstDate(new Date())} update={updateRecordAction} remove={deleteRecordAction} />
        </section>
      </main>
      <SiteFooter />
      <BottomTabs active="dashboard" />
    </div>
  )
}
