// 데모로 둘러보기 (설계 4.4, 시나리오 다): 데모 세션을 만들고 대시보드로. 링크 미리 불러오기로 세션이 생기지 않게 POST 만 받는다
import { NextResponse } from 'next/server'
import { getDb } from '@/server/db/client'
import { sessionCookieName, startDemoSession } from '@/server/demo/session'

export async function POST(request: Request) {
  const { token, expires } = await startDemoSession(getDb(), new Date())
  const url = new URL(request.url)
  const secure = url.protocol === 'https:'
  const res = NextResponse.redirect(new URL('/dashboard', url), 303)
  res.cookies.set(sessionCookieName(secure), token, { httpOnly: true, sameSite: 'lax', path: '/', secure, expires })
  return res
}
