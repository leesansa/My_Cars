import { describe, expect, it } from 'vitest'
import { clampValue, dateLabel, daysInMonth, displayValue, firstWeekday, monthCells, pageValue, stepValue } from '../calendar'

describe('달력 날짜판', () => {
  it('달의 날 수 · 1일 요일 (윤년 포함)', () => {
    expect(daysInMonth(2026, 2)).toBe(28)
    expect(daysInMonth(2028, 2)).toBe(29)
    expect(daysInMonth(2026, 12)).toBe(31)
    expect(firstWeekday(2026, 12)).toBe(2) // 2026-12-01 화요일
  })

  it('42칸, 1일은 요일 자리에서 시작하고 나머지는 빈칸', () => {
    const cells = monthCells(2026, 12)
    expect(cells).toHaveLength(42)
    expect(cells.slice(0, 3)).toEqual([null, null, '2026-12-01'])
    expect(cells[32]).toBe('2026-12-31')
    expect(cells[33]).toBeNull()
  })
})

describe('키 이동 · 범위', () => {
  it('날짜판: 하루 · 한 주 · 한 달, 달 끝은 그 달 마지막 날로', () => {
    expect(stepValue('date', '2026-12-31', 1)).toBe('2027-01-01')
    expect(stepValue('date', '2026-12-04', -7)).toBe('2026-11-27')
    expect(pageValue('date', '2026-03-31', -1)).toBe('2026-02-28')
  })

  it('월판: 한 달 · 세 달 · 한 해', () => {
    expect(stepValue('month', '2026-12', 1)).toBe('2027-01')
    expect(stepValue('month', '2026-02', -3)).toBe('2025-11')
    expect(pageValue('month', '2026-05', -1)).toBe('2025-05')
  })

  it('범위 밖이면 끝 값으로', () => {
    expect(clampValue('2026-12-10', '2000-01-01', '2026-12-04')).toBe('2026-12-04')
    expect(clampValue('1999-05', '2000-01', '2026-12')).toBe('2000-01')
    expect(clampValue('2026-06', '2000-01', '2026-12')).toBe('2026-06')
  })
})

describe('문구', () => {
  it('읽는 날짜 · 보이는 값', () => {
    expect(dateLabel('2026-12-04')).toBe('2026년 12월 4일 금요일')
    expect(displayValue('date', '2026-12-04')).toBe('2026-12-04')
    expect(displayValue('month', '2026-11')).toBe('2026년 11월')
  })
})
