// 서버 코드에서 현재 로그인한 사용자 id 를 얻는 도구. 다른 사람 데이터 접근을 막는 소유권 검사의 출발점
import { redirect } from 'next/navigation'
import { auth } from './config'
import { UnauthorizedError } from './errors'

export { UnauthorizedError }

export async function getUserId(): Promise<string | null> {
  const session = await auth()
  return session?.user?.id ?? null
}

export async function requireUserId(): Promise<string> {
  const id = await getUserId()
  if (!id) throw new UnauthorizedError()
  return id
}

/** 페이지 · Server Action 용: 로그인하지 않았으면 /login 으로 보낸다 (route handler 는 requireUserId → 401) */
export async function requirePageUser(): Promise<string> {
  const id = await getUserId()
  if (!id) redirect('/login')
  return id
}
