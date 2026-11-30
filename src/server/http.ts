// route handler(app/api/*) 공용 도구 (설계 8.3). 오류는 HttpError 로 던지고, route() 가 한국어 JSON 응답으로 바꾼다
import { UnauthorizedError } from '@/server/auth/errors'
import { bearerToken, isValidJobToken } from '@/server/internal/token'

export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
    this.name = 'HttpError'
  }
}

/** HttpError → 그 상태, 로그인 안 됨 → 401. 그 밖의 오류는 던져서 Next 가 500 으로 (내부 정보는 응답에 넣지 않음) */
export function route<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args)
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status })
      if (e instanceof UnauthorizedError) return Response.json({ error: '로그인이 필요합니다' }, { status: 401 })
      throw e
    }
  }
}

/** 본문 JSON. 형식이 틀리면 null (검증은 부르는 쪽에서) */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    return null
  }
}

/** 내부 작업 경로(/api/internal/*, health?db=1): Authorization: Bearer <CRON_SECRET>. CRON_SECRET 이 비어 있으면 항상 거부 */
export function requireJobToken(request: Request): void {
  if (!isValidJobToken(bearerToken(request.headers.get('authorization')), process.env.CRON_SECRET ?? '')) {
    throw new HttpError(401, '권한이 없습니다')
  }
}
