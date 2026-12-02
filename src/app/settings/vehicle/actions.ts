'use server'
// 차량 · 주행 습관 수정 저장 (설계 5.1 /settings/vehicle). 성공하면 설정 화면으로
import { redirect } from 'next/navigation'
import { toKstDate } from '@/lib/domain/dates'
import type { FieldErrors } from '@/lib/validation/fields'
import { DEMO_BLOCKED, requireWriter } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { refreshRecordPages } from '@/server/records/refresh'
import { updateVehicle } from '@/server/vehicles/mutations'

export async function updateVehicleAction(input: unknown): Promise<{ fieldErrors: FieldErrors }> {
  const userId = await requireWriter()
  if (!userId) return DEMO_BLOCKED
  const r = await updateVehicle(getDb(), userId, input, toKstDate(new Date()))
  if (!r.ok) {
    if (r.reason === 'NOT_FOUND') redirect('/onboarding')
    return { fieldErrors: r.fieldErrors }
  }
  refreshRecordPages() // 일 평균 · 차종이 바뀌면 대시보드 · 상세 · 기록이 모두 바뀐다
  redirect('/settings')
}
