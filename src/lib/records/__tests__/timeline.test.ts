import { describe, expect, it } from 'vitest'
import { buildTimeline, type TimelineSource } from '../timeline'

// Figma 13:90 의 데이터: 11/27 엔진오일(실측 연동) · 11/1 직접 입력 · 10/20 에어컨 필터(과거) · 2025-12 온보딩 기록
const src: TimelineSource = {
  readings: [
    { id: 'r0', date: '2026-11-01', km: 42000, source: 'ONBOARDING' },
    { id: 'r1', date: '2026-11-27', km: 43100, source: 'MAINTENANCE' },
  ],
  records: [
    { id: 'm1', itemCode: 'ENGINE_OIL', itemName: '엔진오일·오일필터', date: '2026-11-27', km: 43100, cost: 65000, memo: null, oilProduct: '모빌1', oilViscosity: '0W-40', filterProduct: '보쉬', source: 'MANUAL', odometerReadingId: 'r1' },
    { id: 'm2', itemCode: 'AC_FILTER', itemName: '에어컨(실내) 필터', date: '2026-10-20', km: 41450, cost: 22000, memo: null, oilProduct: null, oilViscosity: null, filterProduct: null, source: 'MANUAL', odometerReadingId: null },
    { id: 'm3', itemCode: 'ENGINE_OIL', itemName: '엔진오일·오일필터', date: '2025-12-01', km: 33300, cost: null, memo: null, oilProduct: null, oilViscosity: null, filterProduct: null, source: 'ONBOARDING', odometerReadingId: null },
  ],
}

describe('buildTimeline', () => {
  it('전체: 연동된 실측은 한 번만, 월별 묶음 · 최신순, 배지', () => {
    const t = buildTimeline(src, 'all')
    expect(t.count).toBe(4)
    expect(t.groups.map((g) => g.month)).toEqual(['2026년 11월', '2026년 10월', '2025년 12월'])
    expect(t.groups[0].entries.map((e) => [e.day, e.title, e.badge, e.km, e.cost])).toEqual([
      ['11/27', '엔진오일·오일필터 교체', '계기판 실측 연동', '43,100 km', '65,000원'],
      ['11/1', '계기판 주행거리 입력', '직접 입력', '42,000 km', null],
    ])
    expect(t.groups[1].entries[0]).toMatchObject({ title: '에어컨(실내) 필터 교체', badge: '과거 정비 기록', kind: 'maintenance' })
    expect(t.groups[2].entries[0]).toMatchObject({ day: '12월', badge: '차량 등록 시 입력한 월 단위 기록' })
  })

  it('정비만 · 계기판 실측만', () => {
    expect(buildTimeline(src, 'maintenance').count).toBe(3)
    const odo = buildTimeline(src, 'odometer')
    expect(odo.count).toBe(2) // 연동된 정비(11/27) + 직접 입력(11/1)
    expect(odo.groups[0].entries.map((e) => e.day)).toEqual(['11/27', '11/1'])
  })

  it('최근 계기판 실측 카드', () => {
    expect(buildTimeline(src, 'all').latestReading).toEqual({ km: '43,100 km', note: '11/27 · 정비 기록에서 반영' })
  })

  it('정비 항목은 수정용 원래 값을 갖고, 실측 항목은 없다', () => {
    const [m, r] = buildTimeline(src, 'all').groups[0].entries
    expect(m.record).toEqual({ date: '2026-11-27', km: 43100, cost: 65000, memo: null, oilProduct: '모빌1', oilViscosity: '0W-40', filterProduct: '보쉬' })
    expect(m.oilInfo).toBe('모빌1 0W-40 · 필터 보쉬')
    expect(r.oilInfo).toBeNull()
    expect(m.linkedReading).toBe('11/27 · 43,100 km')
    expect(r.record).toBeNull()
  })
})
