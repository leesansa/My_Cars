'use server'
// 대시보드의 저장: 일 평균 보정(바꾸기 · 그대로 두기), 계절 점검 체크. 계기판 업데이트는 app/records/actions.ts
import { revalidatePath } from 'next/cache'
import { toKstDate } from '@/lib/domain/dates'
import type { ActionResult } from '@/types'
import { DEMO_BLOCKED, requireWriter } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { refreshRecordPages } from '@/server/records/refresh'
import { setSeasonalCheck } from '@/server/seasonal/mutations'
import { applyCalibration, dismissCalibration } from '@/server/vehicles/mutations'

const NO_SUGGESTION: ActionResult = { fieldErrors: { _: '지금은 보정할 제안이 없어요. 새로고침해 주세요.' } }

export async function applyCalibrationAction(): Promise<ActionResult> {
  const userId = await requireWriter()
  if (!userId) return DEMO_BLOCKED
  const r = await applyCalibration(getDb(), userId)
  if (!r.ok) return NO_SUGGESTION
  refreshRecordPages() // 일 평균이 바뀌면 상세 화면의 예상 시기도 바뀐다
  return { notice: `일 평균 주행거리를 ${r.dailyKm} km 로 바꿨어요.` }
}

export async function dismissCalibrationAction(): Promise<ActionResult> {
  const userId = await requireWriter()
  if (!userId) return DEMO_BLOCKED
  const r = await dismissCalibration(getDb(), userId)
  if (!r.ok) return NO_SUGGESTION
  revalidatePath('/dashboard')
  return {}
}

export async function setSeasonalCheckAction(seasonalItemId: string, checked: boolean): Promise<ActionResult> {
  const userId = await requireWriter()
  if (!userId) return DEMO_BLOCKED
  const r = await setSeasonalCheck(getDb(), userId, seasonalItemId, checked, toKstDate(new Date()))
  if (!r.ok) return { fieldErrors: { _: '이번 계절 점검 항목이 아니에요. 새로고침해 주세요.' } }
  revalidatePath('/dashboard')
  return {}
}
