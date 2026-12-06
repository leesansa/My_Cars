import { describe, expect, it } from 'vitest'
import { recordNotice, savesReading } from '../notice'

const readings = [{ id: 'a', date: '2026-10-01', km: 41000 }, { id: 'b', date: '2026-11-01', km: 42000 }]

const TODAY = '2026-12-31'

describe('savesReading', () => {
  it('최근 실측일 이후 · 더 큰 km 면 실측도 저장', () => {
    expect(savesReading(readings, { date: '2026-11-27', km: 43100 }, TODAY)).toBe(true)
    expect(savesReading(readings, { date: '2026-11-01', km: 42000 }, TODAY)).toBe(true) // 같은 날 같은 값
    expect(savesReading([], { date: '2026-11-27', km: 1 }, TODAY)).toBe(true)
  })
  it('최근 실측일보다 이르면 순서가 맞아도 기록만 (Figma 10:861)', () => {
    expect(savesReading(readings, { date: '2026-10-20', km: 41450 }, TODAY)).toBe(false)
  })
  it('최근 이후인데 km 가 작으면 기록만', () => {
    expect(savesReading(readings, { date: '2026-11-27', km: 41900 }, TODAY)).toBe(false)
  })
})

describe('recordNotice', () => {
  it('오늘 이후 날짜(예정 정비)는 실측으로 남기지 않는다', () => {
    expect(savesReading(readings, { date: '2027-01-05', km: 43100 }, TODAY)).toBe(false)
    expect(recordNotice(readings, { date: '2027-01-05', km: 43100 }, TODAY).body).toMatch(/오늘 이후 날짜/)
  })

  it('저장되면 실측 안내, 이전 날짜면 최근 실측일을 알려 준다', () => {
    expect(recordNotice(readings, { date: '2026-11-27', km: 43100 }, TODAY).title).toBe('다음 교체 시기를 다시 계산해요')
    expect(recordNotice(readings, { date: '2026-10-20', km: 41450 }, TODAY)).toEqual({
      title: '정비 기록만 저장돼요',
      body: '최근 실측일(11/1)보다 이전 날짜예요. 현재 주행거리 추정값은 기존 실측을 기준으로 유지돼요.',
    })
    expect(recordNotice(readings, { date: '2026-11-27', km: 41900 }, TODAY).body).toMatch(/맞지 않는 주행거리/)
  })
})
