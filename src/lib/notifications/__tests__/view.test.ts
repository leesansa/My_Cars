import { describe, expect, it } from 'vitest'
import { buildInboxGroups } from '../view'

const row = (id: string, type: 'DUE_SOON' | 'OVERDUE' | 'SEASONAL', createdAt: string, readAt: string | null = null) =>
  ({ id, type, title: `t${id}`, body: `b${id}`, createdAt, readAt })

describe('알림함 묶음 (Figma 16:90)', () => {
  it('한국 시간 날짜별 · 최신 먼저, 배지 · 시각 · 링크 문구', () => {
    const groups = buildInboxGroups([
      row('1', 'DUE_SOON', '2026-11-01T00:00:00Z', '2026-11-02T00:00:00Z'),
      row('2', 'OVERDUE', '2026-11-26T00:00:00Z'),
      row('3', 'SEASONAL', '2026-10-31T16:30:00Z'), // KST 11/1 01:30
    ])
    expect(groups.map((g) => [g.date, g.items.map((i) => i.id)])).toEqual([['11월 26일', ['2']], ['11월 1일', ['1', '3']]])
    expect(groups[0].items[0]).toEqual({ id: '2', kind: 'over', badge: '교체 필요', time: '09:00', title: 't2', body: 'b2', linkLabel: '정비 상세 보기', read: false })
    expect(groups[1].items[1]).toMatchObject({ kind: 'season', badge: '계절 점검', time: '01:30', linkLabel: '겨울 점검 보기' })
    expect(groups[1].items[0]).toMatchObject({ badge: '곧 교체', read: true })
  })
})
