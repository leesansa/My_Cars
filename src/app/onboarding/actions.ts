'use server'
// 온보딩 제출. 저장 규칙은 createVehicleFromOnboarding 이 갖고, 여기는 로그인 확인과 이동만
import { redirect } from 'next/navigation'
import { toKstDate } from '@/lib/domain/dates'
import type { FieldErrors } from '@/lib/onboarding/schema'
import { DEMO_BLOCKED, requireWriter } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { createVehicleFromOnboarding } from '@/server/vehicles/onboarding'

export async function submitOnboarding(input: unknown): Promise<{ fieldErrors: FieldErrors }> {
  const userId = await requireWriter()
  if (!userId) return DEMO_BLOCKED
  const result = await createVehicleFromOnboarding(getDb(), userId, input, toKstDate(new Date()))
  // 이미 차가 있으면(두 번 제출 · 다른 탭) 그 차의 대시보드로
  if (result.ok || result.reason === 'ALREADY_REGISTERED') redirect('/dashboard')
  return { fieldErrors: result.fieldErrors }
}
