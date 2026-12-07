// 알림 후보 계산 (설계 기능 차, 9.4 dedupe_key, 10.2 일일 작업). 데모 사용자 제외 · DB INSERT · 발송은 일일 작업이 한다
import { daysBetween, toKstDate } from './dates'
import { isSeasonStartMonth, seasonOf } from './season'
import type { IsoDate, ItemResult } from './types'

export type AlertType = 'DUE_SOON' | 'OVERDUE' | 'SEASONAL'
/** 이미 만든 알림. createdAt 은 ISO(UTC) */
export interface PriorNotification { dedupeKey: string; createdAt: string }
export interface AlertPrefs { dueSoon: boolean; overdue: boolean; seasonal: boolean; allOff: boolean }
/** 설정 행이 없을 때: 모두 켜짐 */
export const DEFAULT_PREFS: AlertPrefs = { dueSoon: true, overdue: true, seasonal: true, allOff: false }
export interface AlertCandidate { type: AlertType; itemCode: string | null; dedupeKey: string; guessed: boolean }

const OVERDUE_MAX = 3 // 주기당 첫 알림 + 재알림 2회
const OVERDUE_GAP_DAYS = 14

export function alertCandidates(a: {
  vehicleId: string; results: ItemResult[]; prior: PriorNotification[]; prefs: AlertPrefs; today: IsoDate
}): AlertCandidate[] {
  const { vehicleId, results, prior, prefs, today } = a
  if (prefs.allOff) return []
  const sent = new Set(prior.map((p) => p.dedupeKey))
  const out: AlertCandidate[] = []

  for (const r of results) {
    if (r.cycleKey === null) continue
    if (r.status === 'DUE_SOON' && prefs.dueSoon) {
      const dedupeKey = `DUE_SOON:${vehicleId}:${r.itemCode}:${r.cycleKey}`
      if (!sent.has(dedupeKey)) out.push({ type: 'DUE_SOON', itemCode: r.itemCode, dedupeKey, guessed: r.basis === 'GUESS' })
    }
    // 추정 기준(GUESS)은 OVERDUE 를 보내지 않는다
    if (r.status === 'OVERDUE' && r.basis === 'RECORD' && prefs.overdue) {
      const prefix = `OVERDUE:${vehicleId}:${r.itemCode}:${r.cycleKey}:`
      const mine = prior.filter((p) => p.dedupeKey.startsWith(prefix))
      const k = mine.length
      // 재알림 간격은 진입일이 아니라 직전 OVERDUE 알림의 생성 시각(KST 날짜)부터 센다
      const lastSent = mine.reduce<string | null>((m, p) => (m === null || p.createdAt > m ? p.createdAt : m), null)
      const due = k === 0 || (k < OVERDUE_MAX && lastSent !== null && daysBetween(toKstDate(new Date(lastSent)), today) >= OVERDUE_GAP_DAYS)
      if (due) out.push({ type: 'OVERDUE', itemCode: r.itemCode, dedupeKey: `${prefix}${k}`, guessed: false })
    }
  }

  if (prefs.seasonal && isSeasonStartMonth(today)) {
    const dedupeKey = `SEASONAL:${vehicleId}:${seasonOf(today).seasonKey}`
    if (!sent.has(dedupeKey)) out.push({ type: 'SEASONAL', itemCode: null, dedupeKey, guessed: false })
  }
  return out
}
