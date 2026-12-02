// 매일 한 번 도는 작업. Vercel Schedules 가 매일 09:00 KST(±15분)에 /api/internal/run-daily 로 부른다 (vercel.json).
// 정비 알림을 만들어 알림함에 넣고 구독 기기로 보낸 뒤, 데모 데이터를 오늘 기준으로 다시 만든다 (설계 10.2)
import { toKstDate } from '@/lib/domain/dates'
import { getDb } from '@/server/db/client'
import { resetDemo } from '@/server/demo/seed'
import { runDailyNotifications } from '@/server/notifications/daily'
import { sendToUser } from '@/server/push/send'
import { getVapid } from '@/server/push/vapid'

export async function runDaily(now: Date) {
  const startedAt = now.toISOString()
  console.log(`[runDaily] 시작 ${startedAt}`)
  const db = getDb()
  const vapid = getVapid()
  const result = await runDailyNotifications(db, now, (userId, payload) => sendToUser(db, userId, payload, vapid))
  // 데모 재생성이 실패해도 알림 결과는 돌려준다 (데모는 다음 날 또는 첫 진입 때 다시 만들어진다)
  const demo = await resetDemo(db, toKstDate(now)).then(() => true, (e) => (console.error('[runDaily] 데모 재생성 실패', e), false))
  console.log(`[runDaily] 끝 사용자 ${result.users} · 새 알림 ${result.created} · 푸시 ${result.pushed} · 데모 ${demo ? '갱신' : '실패'}`)
  return { startedAt, ...result, demo }
}
