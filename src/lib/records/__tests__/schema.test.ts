import { describe, expect, it } from 'vitest'
import { oilLabel, parseReading, parseRecord } from '../schema'

const TODAY = '2026-11-26'
const ok = { date: '2026-11-20', km: 43100, cost: 65000, memo: '엔진오일과 필터 교체' }

describe('parseRecord (설계 12장)', () => {
  it('경계값: 오늘 · 0km · 비용 0 · 메모 500자는 통과', () => {
    expect(parseRecord({ ...ok, date: TODAY, km: 0, cost: 0, memo: 'ㄱ'.repeat(500) }, TODAY).ok).toBe(true)
  })
  it('빈 비용 · 메모는 null', () => {
    const r = parseRecord({ ...ok, cost: null, memo: '  ' }, TODAY)
    expect(r.ok && r.data).toMatchObject({ cost: null, memo: null })
  })
  it.each([
    ['1년 넘게 뒤', { date: '2027-11-27' }, 'date'],
    ['없는 날짜', { date: '2026-02-30' }, 'date'],
    ['km 없음', { km: Number.NaN }, 'km'],
    ['km 음수', { km: -1 }, 'km'],
    ['비용 음수', { cost: -1 }, 'cost'],
    ['비용 소수', { cost: 1.5 }, 'cost'],
    ['메모 501자', { memo: 'ㄱ'.repeat(501) }, 'memo'],
  ])('%s → 그 칸 오류', (_, bad, field) => {
    const r = parseRecord({ ...ok, ...bad }, TODAY)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.fieldErrors[field]).toBeTruthy()
  })
  it('오류 문구는 한국어', () => {
    const r = parseRecord({ ...ok, date: '2026-11-27', km: Number.NaN }, TODAY)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.values(r.fieldErrors).join()).not.toMatch(/[a-zA-Z]{4,}/)
  })
})

describe('parseReading', () => {
  it('날짜 · km 만', () => {
    expect(parseReading({ date: TODAY, km: 42000 }, TODAY)).toEqual({ ok: true, data: { date: TODAY, km: 42000 } })
    expect(parseReading({ date: '2026-11-27', km: 42000 }, TODAY).ok).toBe(false)
  })
})

describe('parseRecord 미래 날짜 · 오일 제품', () => {
  it('1년 뒤까지는 받고, 제품 칸은 다듬어 저장', () => {
    const r = parseRecord({ ...ok, date: '2027-11-26', oilProduct: ' 모빌1 ', oilViscosity: '0W-40', filterProduct: '' }, TODAY)
    expect(r).toEqual({ ok: true, data: { ...ok, date: '2027-11-26', oilProduct: '모빌1', oilViscosity: '0W-40', filterProduct: null } })
  })
  it('제품 칸을 안 보내면 null', () => {
    const r = parseRecord(ok, TODAY)
    expect(r.ok && r.data.oilProduct).toBeNull()
  })
})

describe('oilLabel', () => {
  it('제품 · 점도 · 필터를 한 줄로', () => {
    expect(oilLabel({ oilProduct: '모빌1', oilViscosity: '0W-40', filterProduct: '보쉬' })).toBe('모빌1 0W-40 · 필터 보쉬')
    expect(oilLabel({ oilProduct: null, oilViscosity: '0W-40', filterProduct: null })).toBe('0W-40')
    expect(oilLabel({ oilProduct: null, oilViscosity: null, filterProduct: null })).toBeNull()
  })
})
