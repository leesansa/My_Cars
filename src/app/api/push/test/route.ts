// 로그인한 사용자의 모든 기기로 테스트 알림 1건 발송 (알림 설정 화면 · 0주차 확인용)
import { requireWriterId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { route } from '@/server/http'
import { sendToUser } from '@/server/push/send'
import { getVapid } from '@/server/push/vapid'

export const POST = route(async () => {
  const userId = await requireWriterId()
  const result = await sendToUser(getDb(), userId, { title: '테스트 알림', body: '알림이 잘 도착했어요', url: '/dashboard' }, getVapid())
  return Response.json(result)
})
