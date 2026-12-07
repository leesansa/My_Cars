// 네이버 쇼핑인사이트(NAVER API HUB) 키워드 검색 클릭 추이: 요청 본문 · 응답 정리 · 화면 문구 (순수 함수)
import { addDays, addMonths } from '../domain/dates'
import type { IsoDate } from '@/lib/domain/types'

/** 네이버쇼핑 자동차용품 분야 cat_id. shortcut: 확인 전 값, 틀리면 API 가 빈 결과를 돌려 카드가 숨는다 */
export const CAR_GOODS_CID = '50000055'

export type TrendPoint = { month: number; ratio: number }

/** 오늘 기준 지난 12개월(이번 달 제외)의 월별 추이 요청 본문 */
export function trendRequest(keyword: string, today: IsoDate) {
  const thisMonth = (today.slice(0, 8) + '01') as IsoDate
  return {
    startDate: addMonths(thisMonth, -12),
    endDate: addDays(thisMonth, -1),
    timeUnit: 'month',
    category: CAR_GOODS_CID,
    keyword: [{ name: keyword, param: [keyword] }],
  }
}

/** 응답 → 월별 비율. 데이터가 없으면 null */
export function parseTrend(body: unknown): TrendPoint[] | null {
  const data = (body as { results?: { data?: { period?: string; ratio?: number }[] }[] } | null)?.results?.[0]?.data
  if (!Array.isArray(data) || data.length === 0) return null
  return data
    .filter((d) => typeof d.period === 'string' && typeof d.ratio === 'number')
    .map((d) => ({ month: Number(d.period!.slice(5, 7)), ratio: Math.round(d.ratio!) }))
}

/** 카드 아래 요약 문구: 가장 많이 찾은 달, 지난달이 평균보다 많은지 */
export function trendSummary(points: TrendPoint[]): string[] {
  const peak = points.reduce((a, b) => (b.ratio > a.ratio ? b : a))
  const avg = points.reduce((s, p) => s + p.ratio, 0) / points.length
  const last = points[points.length - 1]
  const diff = avg ? Math.round(((last.ratio - avg) / avg) * 100) : 0
  return [
    `최근 1년 중 ${peak.month}월에 가장 많이 찾았어요.`,
    Math.abs(diff) < 5 ? `지난달(${last.month}월)은 1년 평균과 비슷해요.` : `지난달(${last.month}월)은 1년 평균보다 ${Math.abs(diff)}% ${diff > 0 ? '많이' : '적게'} 찾았어요.`,
  ]
}
