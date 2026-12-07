'use server'
// 설정 화면 저장: 알림 종류 켜기/끄기, 구독 기기 해제, 지도 북마크 삭제, 회원 탈퇴
import { revalidatePath } from 'next/cache'
import type { ActionResult } from '@/types'
import { deleteAccount } from '@/server/account/delete'
import { signOut } from '@/server/auth/config'
import { DEMO_BLOCKED, requireWriter } from '@/server/auth/session'
import { removeBookmark } from '@/server/bookmarks/bookmarks'
import { getDb } from '@/server/db/client'
import { removeDevice, setPref } from '@/server/notifications/prefs'

export async function setPrefAction(key: string, value: boolean): Promise<ActionResult> {
  const userId = await requireWriter()
  if (!userId) return DEMO_BLOCKED
  const ok = await setPref(getDb(), userId, key, value)
  revalidatePath('/settings')
  return ok ? {} : { fieldErrors: { _: '알림 설정을 바꾸지 못했어요.' } }
}

export async function removeDeviceAction(id: string): Promise<ActionResult> {
  const userId = await requireWriter()
  if (!userId) return DEMO_BLOCKED
  await removeDevice(getDb(), userId, id)
  revalidatePath('/settings')
  return {}
}

/** 폼 action 에 종류 · 장소 id 를 묶어 쓴다 */
export async function removeBookmarkAction(category: string, placeId: string): Promise<void> {
  const userId = await requireWriter()
  if (!userId) return
  await removeBookmark(getDb(), userId, category, placeId)
  revalidatePath('/settings')
  revalidatePath('/map')
}

export async function logoutAction() {
  await signOut({ redirectTo: '/login' })
}

/** 탈퇴: 데이터를 모두 지우고 로그아웃 → /login. 성공하면 돌아오지 않는다(redirect) */
export async function deleteAccountAction(): Promise<ActionResult> {
  const userId = await requireWriter()
  if (!userId) return DEMO_BLOCKED
  await deleteAccount(getDb(), userId)
  await signOut({ redirectTo: '/login' })
  return {}
}
