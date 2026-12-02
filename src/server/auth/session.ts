// 서버 코드에서 현재 로그인한 사용자 id 를 얻는 도구. 다른 사람 데이터 접근을 막는 소유권 검사의 출발점
import { redirect } from 'next/navigation'
import { isDemoUser } from '@/server/demo/user'
import { HttpError } from '@/server/http'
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

/** 데모에서 저장을 시도했을 때 화면에 보여 줄 결과 (ActionResult · { fieldErrors } 모양 모두에 맞음) */
export const DEMO_BLOCKED = { fieldErrors: { _: '데모에서는 저장되지 않아요. 내 차를 등록하면 직접 기록할 수 있어요.' } }

/** 저장하는 Server Action 용: 로그인 확인 + 데모 사용자면 null (호출한 쪽은 DEMO_BLOCKED 를 돌려준다) */
export async function requireWriter(): Promise<string | null> {
  const id = await requirePageUser()
  return isDemoUser(id) ? null : id
}

/** 저장하는 route handler 용: 데모 사용자면 403 */
export async function requireWriterId(): Promise<string> {
  const id = await requireUserId()
  if (isDemoUser(id)) throw new HttpError(403, '데모에서는 저장되지 않아요')
  return id
}

/** 데모 사용자가 열 수 없는 페이지(온보딩 · 설정): 데모면 랜딩으로 */
export async function requireRealPageUser(): Promise<string> {
  const id = await requirePageUser()
  if (isDemoUser(id)) redirect('/')
  return id
}
