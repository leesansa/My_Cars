// 기록 · 실측이 바뀌면 정비 시기가 다시 계산되는 화면들을 새로 그리게 한다 (Server Action 에서 부름)
import { revalidatePath } from 'next/cache'
import type { ActionResult } from '@/types'

/** 기록을 못 찾았을 때 (다른 탭에서 지움 · 남의 기록) */
export const RECORD_NOT_FOUND: ActionResult = { fieldErrors: { _: '기록을 찾을 수 없어요. 새로고침한 뒤 다시 시도해 주세요.' } }

export function refreshRecordPages() {
  revalidatePath('/dashboard')
  revalidatePath('/records')
  revalidatePath('/maintenance/[itemCode]', 'page')
}
