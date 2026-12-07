'use server'
// 알림함 저장: 알림을 열면 읽음 처리 후 그 화면으로, 모두 읽음
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requirePageUser } from '@/server/auth/session'
import { isDemoUser } from '@/server/demo/user'
import { getDb } from '@/server/db/client'
import { markAllRead, openNotification } from '@/server/notifications/mutations'
import { notificationUrl } from '@/server/notifications/queries'

export async function openNotificationAction(id: string) {
  const userId = await requirePageUser()
  // 데모는 여러 사람이 같이 보는 예시라 읽음 표시를 바꾸지 않는다
  const url = isDemoUser(userId) ? await notificationUrl(getDb(), userId, id) : await openNotification(getDb(), userId, id)
  revalidatePath('/notifications')
  // 주소는 일일 작업이 만든 내부 경로뿐이지만, 혹시 몰라 '/' 로 시작하는 것만 따른다 ('//' · '/\' 는 브라우저가 다른 사이트로 읽음)
  redirect(url && /^\/(?![/\\])/.test(url) ? url : '/notifications')
}

export async function markAllReadAction() {
  const userId = await requirePageUser()
  if (!isDemoUser(userId)) await markAllRead(getDb(), userId)
  revalidatePath('/notifications')
}
