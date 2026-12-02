// 데모 테스트 알림 (설계 4.4): 데모 세션에서만, 브라우저 구독 정보를 받아 저장하지 않고 1건 보낸다. 같은 기기는 10분에 1번
import { requireUserId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { isDemoUser } from '@/server/demo/user'
import { HttpError, readJson, route } from '@/server/http'
import { claimDemoSend } from '@/server/push/demo'
import { sendPush } from '@/server/push/send'
import { parseSubscription } from '@/server/push/subscriptions'
import { getVapid } from '@/server/push/vapid'

export const POST = route(async (request: Request) => {
  if (!isDemoUser(await requireUserId())) throw new HttpError(403, '데모에서만 쓸 수 있어요')
  const sub = parseSubscription(await readJson(request))
  if (!sub) throw new HttpError(400, '구독 정보가 올바르지 않습니다')
  if (!(await claimDemoSend(getDb(), sub.endpoint, new Date()))) throw new HttpError(429, '테스트 알림은 10분에 한 번 보낼 수 있어요')
  const r = await sendPush(sub, { title: '브레이크액 교체 시기가 지났어요', body: '데모 알림이에요. 마지막 교체 후 24개월이 지났어요.', url: '/maintenance/BRAKE_FLUID' }, getVapid())
  if (!r.ok) throw new HttpError(502, '알림을 보내지 못했어요. 잠시 뒤 다시 눌러 주세요')
  return Response.json({ ok: true })
})
