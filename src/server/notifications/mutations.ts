// 알림 읽음 처리. 다른 사람 알림은 건드리지 않는다
import { and, eq, isNull } from 'drizzle-orm'
import type { Db } from '@/server/db/client'
import { notifications } from '@/server/db/schema'

/** 읽음으로 바꾸고 이동할 주소를 돌려준다. 내 알림이 아니면 null */
export async function openNotification(db: Db, userId: string, id: string): Promise<string | null> {
  const [row] = await db.update(notifications).set({ readAt: new Date().toISOString() })
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
    .returning({ url: notifications.url })
  return row?.url ?? null
}

export async function markAllRead(db: Db, userId: string): Promise<void> {
  await db.update(notifications).set({ readAt: new Date().toISOString() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
}
