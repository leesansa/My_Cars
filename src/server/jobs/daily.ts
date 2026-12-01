// 매일 한 번 도는 작업. Vercel Schedules 가 매일 09:00 KST(±15분)에 /api/internal/run-daily 로 부른다 (vercel.json).
// 정비 알림을 만들어 알림함에 넣고 구독 기기로 보낸다 (server/notifications/daily.ts)
import { getDb } from '@/server/db/client'
import { runDailyNotifications } from '@/server/notifications/daily'
import { sendToUser } from '@/server/push/send'
import { getVapid } from '@/server/push/vapid'

export async function runDaily(now: Date) {
  const startedAt = now.toISOString()
  console.log(`[runDaily] 시작 ${startedAt}`)
  const db = getDb()
  const vapid = getVapid()
  const result = await runDailyNotifications(db, now, (userId, payload) => sendToUser(db, userId, payload, vapid))
  console.log(`[runDaily] 끝 사용자 ${result.users} · 새 알림 ${result.created} · 푸시 ${result.pushed}`)
  return { startedAt, ...result }
}
