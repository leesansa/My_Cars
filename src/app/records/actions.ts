'use server'
// 기록 타임라인 · 대시보드의 저장: 정비 기록 수정 · 삭제, 계기판 값 업데이트
import { toKstDate } from '@/lib/domain/dates'
import type { ActionResult, RecordValue } from '@/types'
import { DEMO_BLOCKED, requireWriter } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { deleteMaintenanceRecord, updateMaintenanceRecord } from '@/server/records/mutations'
import { refreshRecordPages } from '@/server/records/refresh'
import { addOdometerReading } from '@/server/vehicles/mutations'

const NOT_FOUND: ActionResult = { fieldErrors: { _: '기록을 찾을 수 없어요. 새로고침한 뒤 다시 시도해 주세요.' } }

export async function updateRecordAction(recordId: string, values: RecordValue): Promise<ActionResult> {
  const userId = await requireWriter()
  if (!userId) return DEMO_BLOCKED
  const r = await updateMaintenanceRecord(getDb(), userId, recordId, values, toKstDate(new Date()))
  if (!r.ok) return r.reason === 'INVALID' ? { fieldErrors: r.fieldErrors } : NOT_FOUND
  refreshRecordPages()
  return { notice: r.readingRemoved ? '정비 기록을 고쳤어요. 연결된 계기판 실측은 순서가 맞지 않아 지웠어요.' : '정비 기록을 고쳤어요.' }
}

export async function deleteRecordAction(recordId: string): Promise<ActionResult> {
  const userId = await requireWriter()
  if (!userId) return DEMO_BLOCKED
  const r = await deleteMaintenanceRecord(getDb(), userId, recordId)
  if (!r.ok) return NOT_FOUND
  refreshRecordPages()
  return { notice: '정비 기록을 삭제했어요. 다음 교체 시기를 다시 계산했어요.' }
}

export async function addReadingAction(values: { date: string; km: number }): Promise<ActionResult> {
  const userId = await requireWriter()
  if (!userId) return DEMO_BLOCKED
  const r = await addOdometerReading(getDb(), userId, values, toKstDate(new Date()))
  if (!r.ok) return r.reason === 'INVALID' ? { fieldErrors: r.fieldErrors } : { fieldErrors: { _: '먼저 차량을 등록해 주세요.' } }
  refreshRecordPages()
  return { notice: '계기판 값을 저장했어요. 현재 주행거리 추정을 다시 계산했어요.' }
}
