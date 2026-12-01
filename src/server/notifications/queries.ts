// 알림함 조회. 항상 user_id 로 범위를 좁힌다
import { and, count, desc, eq, isNull } from 'drizzle-orm'
import { buildInboxGroups } from '@/lib/notifications/view'
import type { Db } from '@/server/db/client'
import { notifications } from '@/server/db/schema'
import { loadVehicleContext } from '@/server/vehicles/context'
import type { Inbox } from '@/types'

export async function getInbox(db: Db, userId: string, filter: 'all' | 'unread'): Promise<Inbox> {
  const mine = eq(notifications.userId, userId)
  const [ctx, rows, [{ unread }]] = await Promise.all([
    loadVehicleContext(db, userId),
    db.select().from(notifications).where(filter === 'unread' ? and(mine, isNull(notifications.readAt)) : mine)
      .orderBy(desc(notifications.createdAt)).limit(100), // shortcut: 최근 100건만, 쌓이면 페이지 나누기
    db.select({ unread: count() }).from(notifications).where(and(mine, isNull(notifications.readAt))),
  ])
  return {
    vehicleLabel: ctx ? [ctx.title, ctx.subtitle].join(' · ') : '',
    unread,
    total: rows.length,
    groups: buildInboxGroups(rows),
  }
}
