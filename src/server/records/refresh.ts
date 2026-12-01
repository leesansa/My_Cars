// 기록 · 실측이 바뀌면 정비 시기가 다시 계산되는 화면들을 새로 그리게 한다 (Server Action 에서 부름)
import { revalidatePath } from 'next/cache'

export function refreshRecordPages() {
  revalidatePath('/dashboard')
  revalidatePath('/records')
  revalidatePath('/maintenance/[itemCode]', 'page')
}
