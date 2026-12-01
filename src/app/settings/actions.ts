'use server'
// 설정 화면 저장: 알림 종류 켜기/끄기, 구독 기기 해제, 회원 탈퇴
import { revalidatePath } from 'next/cache'
import type { ActionResult } from '@/types'
import { deleteAccount } from '@/server/account/delete'
import { signOut } from '@/server/auth/config'
import { requirePageUser } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { removeDevice, setPref } from '@/server/notifications/prefs'

export async function setPrefAction(key: string, value: boolean): Promise<ActionResult> {
  const ok = await setPref(getDb(), await requirePageUser(), key, value)
  revalidatePath('/settings')
  return ok ? {} : { fieldErrors: { _: '알림 설정을 바꾸지 못했어요.' } }
}

export async function removeDeviceAction(id: string): Promise<ActionResult> {
  await removeDevice(getDb(), await requirePageUser(), id)
  revalidatePath('/settings')
  return {}
}

/** 탈퇴: 데이터를 모두 지우고 로그아웃 → /login. 성공하면 돌아오지 않는다(redirect) */
export async function deleteAccountAction(): Promise<ActionResult> {
  await deleteAccount(getDb(), await requirePageUser())
  await signOut({ redirectTo: '/login' })
  return {}
}
