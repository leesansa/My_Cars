import { describe, expect, it } from 'vitest'
import { addDays, addMonths, daysBetween, toKstDate } from '../dates'
import { FUEL_TYPES } from '../types'

describe('toKstDate', () => {
  it('KST 자정 경계: UTC 15:30 은 다음 날, 14:59:59 는 같은 날', () => {
    expect(toKstDate(new Date('2026-11-25T15:30:00Z'))).toBe('2026-11-26')
    expect(toKstDate(new Date('2026-11-25T14:59:59Z'))).toBe('2026-11-25')
  })
})

describe('addDays', () => {
  it('달 · 해를 넘겨 더하고 뺀다', () => {
    expect(addDays('2026-11-26', 17)).toBe('2026-12-13')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
})

describe('addMonths', () => {
  it('결과 달의 마지막 날로 일을 자른다', () => {
    expect(addMonths('2025-12-01', 12)).toBe('2026-12-01')
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2028-02-29', 12)).toBe('2029-02-28')
  })
})

describe('daysBetween', () => {
  it('to − from 일수, 거꾸로면 음수', () => {
    expect(daysBetween('2026-11-01', '2026-11-26')).toBe(25)
    expect(daysBetween('2026-12-01', '2026-11-26')).toBe(-5)
  })
})

describe('FUEL_TYPES', () => {
  it('연료 5종', () => {
    expect(FUEL_TYPES).toEqual(['GASOLINE', 'DIESEL', 'LPG', 'HYBRID', 'EV'])
  })
})
