import { describe, expect, it } from 'vitest'
import { FUEL_LABELS, formatDueDate, formatKm, formatMonthDay, STATUS_LABELS } from '../format'

describe('formatKm', () => {
  it('천 단위 구분', () => {
    expect(formatKm(42775)).toBe('42,775')
    expect(formatKm(1234567)).toBe('1,234,567')
    expect(formatKm(0)).toBe('0')
  })
})

describe('formatDueDate (설계 5.4)', () => {
  it('올해면 M/D', () => {
    expect(formatDueDate('2026-12-01', '2026-11-26')).toBe('12/1')
    expect(formatDueDate('2026-11-12', '2026-11-26')).toBe('11/12')
  })
  it('다른 해면 YYYY/MM', () => {
    expect(formatDueDate('2027-03-15', '2026-11-26')).toBe('2027/03')
    expect(formatDueDate('2025-11-12', '2026-11-26')).toBe('2025/11')
  })
})

describe('formatMonthDay', () => {
  it('앞자리 0 없이 M/D', () => {
    expect(formatMonthDay('2026-11-01')).toBe('11/1')
    expect(formatMonthDay('2026-01-09')).toBe('1/9')
  })
})

describe('라벨', () => {
  it('연료 · 상태', () => {
    expect(FUEL_LABELS).toEqual({ GASOLINE: '가솔린', DIESEL: '디젤', LPG: 'LPG', HYBRID: '하이브리드', EV: '전기' })
    expect(STATUS_LABELS).toEqual({ OK: '양호', DUE_SOON: '곧 교체', OVERDUE: '교체 필요', UNKNOWN: '정보 없음' })
  })
})
