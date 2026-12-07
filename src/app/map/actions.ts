'use server'
// 지도 북마크 켜기 · 끄기 (로그인 필요, 데모는 저장 안 됨)
import { revalidatePath } from 'next/cache'
import type { ActionResult } from '@/types'
import { DEMO_BLOCKED, requireWriter } from '@/server/auth/session'
import { addBookmark, removeBookmark } from '@/server/bookmarks/bookmarks'
import { getDb } from '@/server/db/client'

/** on: true 면 추가(장소 정보 검사 후), false 면 삭제 */
export async function toggleBookmarkAction(place: { category: string; placeId: string }, on: boolean): Promise<ActionResult> {
  const userId = await requireWriter()
  if (!userId) return DEMO_BLOCKED
  if (on && !(await addBookmark(getDb(), userId, place))) return { fieldErrors: { _: '북마크하지 못했어요.' } }
  if (!on) await removeBookmark(getDb(), userId, String(place.category), String(place.placeId))
  revalidatePath('/settings')
  return {}
}
