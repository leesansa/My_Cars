import { describe, expect, it } from 'vitest'
import { alertCandidates, type AlertPrefs, type PriorNotification } from '../alerts'
import type { ItemResult } from '../types'

const prefs: AlertPrefs = { dueSoon: true, overdue: true, seasonal: true, allOff: false }
const item = (o: Partial<ItemResult>): ItemResult => ({
  itemCode: 'ENGINE_OIL', status: 'OK', basis: 'RECORD', cycleKey: 'm1',
  lastDoneKm: null, lastDoneDate: null, nextDueKm: null, nextDueDate: null, remainingKm: null, remainingDays: null,
  expectedDate: null, expectedBy: null, progress: 0, ...o,
})
// 기본 today 는 12월(계절 시작 월이 아님)로 두어 SEASONAL 이 섞이지 않게 한다
const run = (results: ItemResult[], prior: PriorNotification[] = [], today = '2026-12-10', p = prefs) =>
  alertCandidates({ vehicleId: 'v1', results, prior, prefs: p, today })

describe('DUE_SOON', () => {
  it('처음이면 후보', () => {
    expect(run([item({ status: 'DUE_SOON' })])).toEqual([
      { type: 'DUE_SOON', itemCode: 'ENGINE_OIL', dedupeKey: 'DUE_SOON:v1:ENGINE_OIL:m1', guessed: false },
    ])
  })
  it('같은 주기에 이미 보냈으면 없음', () => {
    expect(run([item({ status: 'DUE_SOON' })], [{ dedupeKey: 'DUE_SOON:v1:ENGINE_OIL:m1', createdAt: '2026-11-20T00:00:00Z' }])).toHaveLength(0)
  })
  it('추정 기준이면 guessed', () => {
    expect(run([item({ status: 'DUE_SOON', basis: 'GUESS', cycleKey: 'guess-4' })])[0])
      .toMatchObject({ dedupeKey: 'DUE_SOON:v1:ENGINE_OIL:guess-4', guessed: true })
  })
  it('OK · UNKNOWN 은 후보가 아니다', () => {
    expect(run([item({ status: 'OK' }), item({ status: 'UNKNOWN', basis: 'NONE', cycleKey: null })])).toHaveLength(0)
  })
})

describe('OVERDUE', () => {
  const od = item({ status: 'OVERDUE' })
  const odOnly = (c: ReturnType<typeof run>) => c.filter((x) => x.type === 'OVERDUE')
  const p0 = { dedupeKey: 'OVERDUE:v1:ENGINE_OIL:m1:0', createdAt: '2026-11-01T00:00:00Z' }
  const p1 = { dedupeKey: 'OVERDUE:v1:ENGINE_OIL:m1:1', createdAt: '2026-11-15T00:00:00Z' }
  const p2 = { dedupeKey: 'OVERDUE:v1:ENGINE_OIL:m1:2', createdAt: '2026-11-29T00:00:00Z' }

  it('추정 기준은 보내지 않는다', () => {
    expect(run([item({ status: 'OVERDUE', basis: 'GUESS', cycleKey: 'guess-4' })])).toHaveLength(0)
  })
  it('첫 알림은 :0', () => {
    expect(run([od])[0].dedupeKey).toBe('OVERDUE:v1:ENGINE_OIL:m1:0')
  })
  it('직전 알림으로부터 13일이면 없음, 14일이면 :1', () => {
    expect(odOnly(run([od], [p0], '2026-11-14'))).toHaveLength(0)
    expect(odOnly(run([od], [p0], '2026-11-15'))[0].dedupeKey).toBe('OVERDUE:v1:ENGINE_OIL:m1:1')
  })
  it('간격은 가장 최근 OVERDUE 알림 기준 (배열 순서와 무관)', () => {
    expect(odOnly(run([od], [p1, p0], '2026-11-28'))).toHaveLength(0)
    expect(odOnly(run([od], [p1, p0], '2026-11-29'))[0].dedupeKey).toBe('OVERDUE:v1:ENGINE_OIL:m1:2')
  })
  it('간격은 KST 날짜로 센다 (UTC 15시 이후 생성 = 다음 날)', () => {
    const late = { dedupeKey: 'OVERDUE:v1:ENGINE_OIL:m1:0', createdAt: '2026-11-01T15:00:00Z' } // KST 11/2
    expect(odOnly(run([od], [late], '2026-11-15'))).toHaveLength(0)
    expect(odOnly(run([od], [late], '2026-11-16'))).toHaveLength(1)
  })
  it('주기당 총 3회에서 끝', () => {
    expect(run([od], [p0, p1, p2], '2027-01-30')).toHaveLength(0)
  })
  it('새 정비 기록 → 새 주기라 다시 :0', () => {
    expect(run([item({ status: 'OVERDUE', cycleKey: 'm2' })], [p0, p1, p2])[0].dedupeKey).toBe('OVERDUE:v1:ENGINE_OIL:m2:0')
  })
  it('다른 차 · 다른 항목 · 접두사가 겹치는 주기(m10)의 알림은 세지 않는다', () => {
    const others = [
      { dedupeKey: 'OVERDUE:v2:ENGINE_OIL:m1:0', createdAt: '2026-12-09T00:00:00Z' },
      { dedupeKey: 'OVERDUE:v1:AC_FILTER:m1:0', createdAt: '2026-12-09T00:00:00Z' },
      { dedupeKey: 'OVERDUE:v1:ENGINE_OIL:m10:0', createdAt: '2026-12-09T00:00:00Z' },
    ]
    expect(run([od], others)[0].dedupeKey).toBe('OVERDUE:v1:ENGINE_OIL:m1:0')
  })
})

describe('SEASONAL', () => {
  it('계절 시작 월이고 이번 시즌에 안 보냈으면 후보', () => {
    expect(run([], [], '2026-11-26')).toEqual([{ type: 'SEASONAL', itemCode: null, dedupeKey: 'SEASONAL:v1:2026-WINTER', guessed: false }])
  })
  it('이번 시즌에 보냈으면 없음', () => {
    expect(run([], [{ dedupeKey: 'SEASONAL:v1:2026-WINTER', createdAt: '2026-11-01T00:00:00Z' }], '2026-11-26')).toHaveLength(0)
  })
  it('계절 시작 월이 아니면 없음', () => {
    expect(run([], [], '2026-12-01')).toHaveLength(0)
  })
})

describe('설정 · 순서', () => {
  it('전체 끄기면 아무것도 없음', () => {
    expect(run([item({ status: 'DUE_SOON' })], [], '2026-11-26', { ...prefs, allOff: true })).toHaveLength(0)
  })
  it('종류별 끄기', () => {
    expect(run([item({ status: 'DUE_SOON' })], [], '2026-12-01', { ...prefs, dueSoon: false })).toHaveLength(0)
    expect(run([item({ status: 'OVERDUE' })], [], '2026-12-01', { ...prefs, overdue: false })).toHaveLength(0)
    expect(run([], [], '2026-11-26', { ...prefs, seasonal: false })).toHaveLength(0)
  })
  it('결과 순서대로 항목 후보, 마지막에 SEASONAL', () => {
    const res = [item({ itemCode: 'A', status: 'OVERDUE' }), item({ itemCode: 'B', status: 'DUE_SOON' })]
    expect(run(res, [], '2026-11-26').map((c) => c.type)).toEqual(['OVERDUE', 'DUE_SOON', 'SEASONAL'])
  })
})
