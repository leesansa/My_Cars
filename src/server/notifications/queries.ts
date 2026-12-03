// 알림함 조회. 항상 user_id 로 범위를 좁힌다
import { and, count, desc, eq, isNull } from 'drizzle-orm'
import { buildInboxGroups } from '@/lib/notifications/view'
import type { Db } from '@/server/db/client'
import { notifications } from '@/server/db/schema'
import { getVehicleSummary } from '@/server/vehicles/queries'
import type { Inbox } from '@/types'

export async function getInbox(db: Db, userId: string, filter: 'all' | 'unread'): Promise<Inbox> {
  const mine = eq(notifications.userId, userId)
  const [ctx, rows, unread] = await Promise.all([
    getVehicleSummary(db, userId),
    db.select().from(notifications).where(filter === 'unread' ? and(mine, isNull(notifications.readAt)) : mine)
      .orderBy(desc(notifications.createdAt)).limit(100), // shortcut: 최근 100건만, 쌓이면 페이지 나누기
    countUnread(db, userId),
  ])
  return {
    vehicleLabel: ctx ? [ctx.title, ctx.subtitle].join(' · ') : '',
    unread,
    total: rows.length,
    groups: buildInboxGroups(rows),
  }
}

/** 안 읽은 알림 수 (알림함 필터 · 헤더 종 아이콘) */
export async function countUnread(db: Db, userId: string): Promise<number> {
  const [{ unread }] = await db.select({ unread: count() }).from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
  return unread
}

/** 알림이 가리키는 주소만 (읽음 표시는 바꾸지 않음, 데모용). 내 알림이 아니면 null */
export async function notificationUrl(db: Db, userId: string, id: string): Promise<string | null> {
  const [row] = await db.select({ url: notifications.url }).from(notifications).where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
  return row?.url ?? null
}
