'use server'
// 정비 항목 상세의 저장: 정비 완료 기록 추가 · 수정. 규칙은 server/records/mutations.ts 가 갖고, 여기는 로그인 · 갱신 · 알림 문구만
import { toKstDate } from '@/lib/domain/dates'
import type { ActionResult, RecordValue } from '@/types'
import { requirePageUser } from '@/server/auth/session'
import { getDb } from '@/server/db/client'
import { addMaintenanceRecord, updateMaintenanceRecord } from '@/server/records/mutations'
import { refreshRecordPages } from '@/server/records/refresh'

const NOT_FOUND: ActionResult = { fieldErrors: { _: '기록을 찾을 수 없어요. 새로고침한 뒤 다시 시도해 주세요.' } }

export async function addRecordAction(itemCode: string, values: RecordValue): Promise<ActionResult> {
  const r = await addMaintenanceRecord(getDb(), await requirePageUser(), itemCode, values, toKstDate(new Date()))
  if (!r.ok) return r.reason === 'INVALID' ? { fieldErrors: r.fieldErrors } : NOT_FOUND
  refreshRecordPages()
  return { notice: r.readingSaved ? '정비 기록을 저장했어요. 다음 교체 시기를 다시 계산했어요.' : '정비 기록만 저장했어요. 주행거리 추정은 기존 실측을 기준으로 유지돼요.' }
}

export async function updateRecordAction(recordId: string, values: RecordValue): Promise<ActionResult> {
  const r = await updateMaintenanceRecord(getDb(), await requirePageUser(), recordId, values, toKstDate(new Date()))
  if (!r.ok) return r.reason === 'INVALID' ? { fieldErrors: r.fieldErrors } : NOT_FOUND
  refreshRecordPages()
  return { notice: r.readingRemoved ? '정비 기록을 고쳤어요. 연결된 계기판 실측은 순서가 맞지 않아 지웠어요.' : '정비 기록을 고쳤어요.' }
}
