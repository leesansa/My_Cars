import { describe, expect, it } from 'vitest'
import { parseTrend, trendRequest, trendSummary } from '../trend'

describe('쇼핑인사이트 추이', () => {
  it('이번 달을 뺀 지난 12개월을 월 단위로 묻는다', () => {
    const body = trendRequest('엔진오일', '2026-12-07')
    expect(body).toMatchObject({ startDate: '2025-12-01', endDate: '2026-11-30', timeUnit: 'month', keyword: [{ name: '엔진오일', param: ['엔진오일'] }] })
    expect(trendRequest('엔진오일', '2026-01-31')).toMatchObject({ startDate: '2025-01-01', endDate: '2025-12-31' })
  })

  it('응답을 월 · 반올림 비율로 바꾸고, 12개월이 다 차지 않으면 null', () => {
    const data = [{ period: '2025-12-01', ratio: 55.4 }, ...Array.from({ length: 11 }, (_, i) => ({ period: `2026-${String(i + 1).padStart(2, '0')}-01`, ratio: 100 }))]
    const points = parseTrend({ results: [{ data }] })
    expect(points).toHaveLength(12)
    expect(points?.slice(0, 2)).toEqual([{ month: 12, ratio: 55 }, { month: 1, ratio: 100 }])
    expect(parseTrend({ results: [{ data: data.slice(0, 2) }] })).toBeNull()
    expect(parseTrend({ results: [{ data: [] }] })).toBeNull()
    expect(parseTrend(null)).toBeNull()
  })

  it('가장 많이 찾은 달과 지난달의 평균 대비 차이를 알려 준다', () => {
    expect(trendSummary([{ month: 10, ratio: 100 }, { month: 11, ratio: 50 }])).toEqual([
      '최근 1년 중 10월에 가장 많이 찾았어요.',
      '지난달(11월)은 1년 평균보다 33% 적게 찾았어요.',
    ])
    expect(trendSummary([{ month: 10, ratio: 50 }, { month: 11, ratio: 51 }])[1]).toBe('지난달(11월)은 1년 평균과 비슷해요.')
  })
})
