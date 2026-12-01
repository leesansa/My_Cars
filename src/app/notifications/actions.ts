'use server'
// 알림함 저장: 알림을 열면 읽음 처리 후 그 화면으로, 모두 읽음
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requirePageUser } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { markAllRead, openNotification } from '@/server/notifications/mutations'

export async function openNotificationAction(id: string) {
  const url = await openNotification(getDb(), await requirePageUser(), id)
  revalidatePath('/notifications')
  // 주소는 일일 작업이 만든 내부 경로뿐이지만, 혹시 몰라 '/' 로 시작하는 것만 따른다
  redirect(url?.startsWith('/') && !url.startsWith('//') ? url : '/notifications')
}

export async function markAllReadAction() {
  await markAllRead(getDb(), await requirePageUser())
  revalidatePath('/notifications')
}
