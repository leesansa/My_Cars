// 알림함 (설계 5.1 /notifications, Figma 16:89). 필터는 주소의 ?filter=unread
import type { Metadata } from 'next'
import Link from 'next/link'
import { DemoBanner } from '@/components/common/DemoBanner'
import { PageLayout } from '@/components/common/PageLayout'
import { InboxList } from '@/components/notifications/InboxList'
import { requirePageUser } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { isDemoUser } from '@/server/demo/user'
import { getInbox } from '@/server/notifications/queries'
import { markAllReadAction, openNotificationAction } from './actions'

export const metadata: Metadata = { title: '알림함 | 마이카노트' }

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const filter = (await searchParams).filter === 'unread' ? 'unread' : 'all'
  const userId = await requirePageUser()
  const inbox = await getInbox(getDb(), userId, filter)

  return (
    <PageLayout className="inbox" active="notifications">
      <main className="inbox__main page">
        <section className="inbox__hero">
          <div className="inbox__hero-name">
            <span className="inbox__hero-icon"><span className="icon icon--bell" /></span>
            <div>
              <h1 className="inbox__heading">알림함</h1>
              {inbox.vehicleLabel && <p className="inbox__lead">{inbox.vehicleLabel}</p>}
            </div>
          </div>
          <Link className="inbox__hero-button" href="/settings#notifications"><span className="icon icon--gear" />알림 설정</Link>
        </section>

        {isDemoUser(userId) && <DemoBanner>예시 알림을 눌러 정비 상세와 계절 점검을 둘러볼 수 있어요.</DemoBanner>}
        <section className="inbox__panel" aria-label="알림 목록">
          <div className="inbox__toolbar">
            <nav className="inbox__filters" aria-label="알림 읽음 상태">
              <Link className={`inbox__filter${filter === 'all' ? ' is-on' : ''}`} href="/notifications" aria-current={filter === 'all' ? 'page' : undefined}>전체</Link>
              <Link className={`inbox__filter${filter === 'unread' ? ' is-on' : ''}`} href="/notifications?filter=unread" aria-current={filter === 'unread' ? 'page' : undefined}>
                안 읽음{inbox.unread > 0 && <span className="inbox__count" aria-label={`${inbox.unread}개`}>{inbox.unread}</span>}
              </Link>
            </nav>
            <form action={markAllReadAction}>
              <button type="submit" className="inbox__read-all" disabled={inbox.unread === 0}><span className="icon icon--check" />모두 읽음</button>
            </form>
          </div>
          <InboxList inbox={inbox} filter={filter} open={openNotificationAction} />
        </section>

        <p className="inbox__note"><span className="icon icon--info" />기기 알림을 받지 않아도, 켜 둔 알림 종류는 알림함에 표시돼요.</p>
      </main>
    </PageLayout>
  )
}
