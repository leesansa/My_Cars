// 차량 소식: 네이버 뉴스 검색. 2026-06 부터 NAVER API HUB(네이버 클라우드 플랫폼)로 옮겨짐 (계획 7)
// 캐시는 검색어마다 30분(설계 11.3). 실패는 던져서 캐시에 남지 않게 한다
import { unstable_cache } from 'next/cache'
import { type NewsItem, toNewsItems } from '@/lib/external/news'

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>
const URL_BASE = 'https://naverapihub.apigw.ntruss.com/search/v1/news'

export async function fetchNews(q: string, keys: { id?: string; secret?: string }, fetchFn: FetchFn = fetch): Promise<NewsItem[]> {
  if (!keys.id || !keys.secret) throw new Error('NAVER_CLIENT_ID/SECRET 없음')
  const url = `${URL_BASE}?${new URLSearchParams({ query: q, display: '20', sort: 'date', format: 'json' })}`
  const res = await fetchFn(url, {
    cache: 'no-store',
    headers: { 'X-NCP-APIGW-API-KEY-ID': keys.id, 'X-NCP-APIGW-API-KEY': keys.secret },
    signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new Error(`뉴스 ${res.status}`)
  const items = toNewsItems(await res.json())
  if (!items) throw new Error('뉴스 응답 형식 오류')
  return items
}

const cachedNews = unstable_cache(
  (q: string) => fetchNews(q, { id: process.env.NAVER_CLIENT_ID, secret: process.env.NAVER_CLIENT_SECRET }),
  ['news-naver-hub-v1'],
  { revalidate: 1800 },
)

export async function searchNews(q: string): Promise<{ ok: true; items: NewsItem[] } | { ok: false }> {
  try {
    return { ok: true, items: await cachedNews(q) }
  } catch (e) {
    console.warn('[news] 검색 실패', e instanceof Error ? e.message : e)
    return { ok: false }
  }
}
