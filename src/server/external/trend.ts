// 네이버 쇼핑인사이트 키워드 추이 (NAVER API HUB). 인증키는 서버에만 둔다
// 월별 값이라 하루 캐시 (하루 호출 한도 절약)
import { toKstDate } from '@/lib/domain/dates'
import { parseTrend, trendRequest, type TrendPoint } from '@/lib/external/trend'

const ENDPOINT = 'https://naverapihub.apigw.ntruss.com/shopping/v1/category/keywords'

/** 지난 12개월 추이. 키가 없거나 받지 못하면 null (화면은 카드를 숨긴다) */
export async function fetchTrend(keyword: string, id = process.env.NAVER_API_HUB_CLIENT_ID, secret = process.env.NAVER_API_HUB_CLIENT_SECRET): Promise<TrendPoint[] | null> {
  if (!id || !secret) return null
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-NCP-APIGW-API-KEY-ID': id, 'X-NCP-APIGW-API-KEY': secret },
      body: JSON.stringify(trendRequest(keyword, toKstDate(new Date()))),
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw new Error(`쇼핑인사이트 ${res.status} ${await res.text().catch(() => '')}`)
    return parseTrend(await res.json())
  } catch (e) {
    console.error('[trend] 쇼핑인사이트 실패', e)
    return null
  }
}
