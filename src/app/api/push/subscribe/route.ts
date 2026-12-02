// 푸시 구독 저장(POST) · 해제(DELETE). 로그인한 사용자 본인 것만
import { requireWriterId } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { HttpError, readJson, route } from '@/server/http'
import { deleteSubscription, parseSubscription, upsertSubscription } from '@/server/push/subscriptions'

export const POST = route(async (request: Request) => {
  const userId = await requireWriterId()
  const sub = parseSubscription(await readJson(request))
  if (!sub) throw new HttpError(400, '구독 정보가 올바르지 않습니다')
  await upsertSubscription(getDb(), userId, sub, request.headers.get('user-agent')?.slice(0, 300))
  return Response.json({ ok: true })
})

export const DELETE = route(async (request: Request) => {
  const userId = await requireWriterId()
  const endpoint = ((await readJson(request)) as { endpoint?: unknown } | null)?.endpoint
  if (typeof endpoint !== 'string') throw new HttpError(400, 'endpoint 가 필요합니다')
  await deleteSubscription(getDb(), userId, endpoint)
  return Response.json({ ok: true })
})
