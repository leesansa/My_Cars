// 알림 문구 (설계 10.4, Figma 16:90). 일일 작업이 알림함에 저장하고 푸시로도 보낸다
import { daysBetween } from '@/lib/domain/dates'
import type { Season } from '@/lib/domain/season'
import type { IsoDate, ItemResult } from '@/lib/domain/types'
import { formatKm, formatMonthDay } from '@/lib/format'

export interface Message { title: string; body: string; url: string }

const SEASON_NAMES: Record<Season, string> = { SPRING: '봄철', SUMMER: '여름철', FALL: '가을철', WINTER: '겨울철' }

/** 달력 기준으로 꽉 찬 개월 수 (2024-11-12 → 2026-11-26 = 24) */
function monthsBetween(from: IsoDate, to: IsoDate): number {
  const [y1, m1, d1] = from.split('-').map(Number)
  const [y2, m2, d2] = to.split('-').map(Number)
  return (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0)
}

/** 곧 교체(DUE_SOON) · 교체 필요(OVERDUE) 항목 알림 */
export function itemMessage(name: string, r: ItemResult, today: IsoDate): Message {
  const url = `/maintenance/${r.itemCode}`
  if (r.status === 'OVERDUE') {
    const body = r.expectedBy === 'DISTANCE' && r.remainingKm !== null
      ? `교체 주기보다 약 ${formatKm(-r.remainingKm)} km 더 달렸어요.`
      : r.lastDoneDate && daysBetween(r.lastDoneDate, today) > 0
        ? `마지막 교체 후 ${monthsBetween(r.lastDoneDate, today)}개월이 지났어요.`
        : '교체 주기가 지났어요.'
    return { title: `${name} 교체 시기가 지났어요`, body, url }
  }
  if (r.basis === 'GUESS') {
    return { title: `${name} 교체 시기가 다가왔을 수 있어요`, body: '최근 교체 기록이 없어 일반 주기를 기준으로 추정했어요.', url }
  }
  const body = r.expectedDate ? `${formatMonthDay(r.expectedDate)} 교체 예정이에요.` : '교체 시기가 가까워졌어요.'
  return { title: `${name} 교체 시기가 다가와요`, body, url }
}

/** 계절 시작 알림. 점검 항목은 앞의 세 개만 */
export function seasonalMessage(season: Season, labels: string[]): Message {
  return { title: `${SEASON_NAMES[season]} 차량 점검 시즌이에요`, body: `${labels.slice(0, 3).join(', ')}을 확인해 보세요.`, url: '/dashboard' }
}

/** 같은 사용자에게 새 알림이 여러 개면 푸시는 한 번으로 묶는다 (설계 10.2). names 는 알림마다 항목 이름 */
export function bundlePush(messages: Message[], names: string[] = []): Message {
  if (messages.length === 1) return messages[0]
  return { title: `정비 알림 ${messages.length}건`, body: `${names[0]} 외 ${messages.length - 1}건을 확인해 보세요.`, url: '/notifications' }
}
