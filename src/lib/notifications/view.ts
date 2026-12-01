// 알림함 표시 (Figma 16:90): 한국 시간 날짜별로 묶고(최신 먼저), 종류 배지 · 시각 · 링크 문구를 만든다
import { toKstDate } from '@/lib/domain/dates'
import { seasonOf } from '@/lib/domain/season'
import type { InboxItem } from '@/types'

type Row = { id: string; type: 'DUE_SOON' | 'OVERDUE' | 'SEASONAL' | 'TEST'; title: string; body: string; createdAt: string; readAt: string | null }

const KIND = {
  OVERDUE: { kind: 'over', badge: '교체 필요' },
  DUE_SOON: { kind: 'soon', badge: '곧 교체' },
  SEASONAL: { kind: 'season', badge: '계절 점검' },
  TEST: { kind: 'test', badge: '테스트' },
} as const
const SEASON_SHORT = { SPRING: '봄', SUMMER: '여름', FALL: '가을', WINTER: '겨울' } as const

function kstTime(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 9 * 3600_000)
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}

function linkLabel(r: Row, date: string): string {
  if (r.type === 'SEASONAL') return `${SEASON_SHORT[seasonOf(date).season]} 점검 보기`
  if (r.type === 'TEST') return '대시보드 보기'
  return '정비 상세 보기'
}

export function buildInboxGroups(rows: Row[]): { date: string; items: InboxItem[] }[] {
  const groups: { date: string; items: InboxItem[] }[] = []
  for (const r of [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    const day = toKstDate(new Date(r.createdAt))
    const date = `${Number(day.slice(5, 7))}월 ${Number(day.slice(8, 10))}일`
    const item: InboxItem = {
      id: r.id, ...KIND[r.type], time: kstTime(r.createdAt), title: r.title, body: r.body,
      linkLabel: linkLabel(r, day), read: r.readAt !== null,
    }
    const last = groups.at(-1)
    if (last?.date === date) last.items.push(item)
    else groups.push({ date, items: [item] })
  }
  return groups
}
