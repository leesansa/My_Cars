// 데모 세션 (설계 4.4): 데모 사용자의 Auth.js database 세션을 만든다. 그래서 auth() · requirePageUser() 가 그대로 데모 사용자를 읽는다
import { and, eq, lt } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { toKstDate } from '@/lib/domain/dates'
import type { Db } from '@/server/db/client'
import { sessions } from '@/server/db/schema'
import { ensureDemo } from './seed'
import { DEMO_USER_ID } from './user'

const DEMO_SESSION_MS = 2 * 60 * 60 * 1000 // 2시간: 둘러보기에 충분하고, 쌓인 데모 세션은 다음 진입 때 지운다

export async function startDemoSession(db: Db, now: Date): Promise<{ token: string; expires: Date }> {
  await ensureDemo(db, toKstDate(now))
  await db.delete(sessions).where(and(eq(sessions.userId, DEMO_USER_ID), lt(sessions.expires, now)))
  const token = crypto.randomUUID()
  const expires = new Date(now.getTime() + DEMO_SESSION_MS)
  await db.insert(sessions).values({ sessionToken: token, userId: DEMO_USER_ID, expires })
  return { token, expires }
}

/**
 * 데모 세션 행을 지운다(다른 사용자의 세션은 건드리지 않음).
 * Auth.js 는 로그인된 상태에서 새 OAuth 계정으로 로그인하면 그 계정을 현재 사용자에게 연결하므로,
 * 데모 상태로 카카오 · 구글 로그인을 하면 실제 계정이 데모 사용자에 붙는다 → 로그인 전에 이걸 부른다
 */
export async function deleteDemoSession(db: Db, token: string): Promise<void> {
  await db.delete(sessions).where(and(eq(sessions.sessionToken, token), eq(sessions.userId, DEMO_USER_ID)))
}

/** Auth.js 와 같은 쿠키 이름 (https 면 __Secure- 접두사) */
export const sessionCookieName = (secure: boolean) => `${secure ? '__Secure-' : ''}authjs.session-token`

/** 로그인 버튼(Server Action)에서: 쿠키의 세션이 데모면 행과 쿠키를 지운다 (deleteDemoSession 설명) */
export async function endDemoSession(db: Db): Promise<void> {
  const jar = await cookies()
  for (const name of [sessionCookieName(true), sessionCookieName(false)]) {
    const token = jar.get(name)?.value
    if (!token) continue
    await deleteDemoSession(db, token)
    jar.delete(name)
  }
}
