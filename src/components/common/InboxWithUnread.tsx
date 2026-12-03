// 헤더 알림함 + 안 읽은 알림 여부 (서버 컴포넌트, 로그인한 앱 화면의 PageLayout 에서만 씀).
// 따로 읽어서 화면을 막지 않고, 실패해도 헤더 때문에 화면이 깨지지 않게 종만 기본 모양으로
import { unstable_rethrow } from 'next/navigation'
import { Suspense } from 'react'
import { getUserId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { countUnread } from '@/server/notifications/queries'
import { InboxLink } from './InboxLink'

export function InboxWithUnread({ active }: { active: boolean }) {
  return (
    <Suspense fallback={<InboxLink active={active} unread={false} />}>
      <Unread active={active} />
    </Suspense>
  )
}

async function Unread({ active }: { active: boolean }) {
  let unread = false
  try {
    const userId = await getUserId()
    unread = userId ? (await countUnread(getDb(), userId)) > 0 : false
  } catch (e) {
    unstable_rethrow(e) // 동적 렌더링 신호 같은 Next 내부 오류는 삼키지 않는다
    console.error('헤더 안 읽은 알림 수 조회 실패', e)
  }
  return <InboxLink active={active} unread={unread} />
}
