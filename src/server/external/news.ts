// 차량 소식 기사 목록: 구글 뉴스 검색 RSS 를 서버에서 받아 30분 캐시 (설계 데이터 캐시 1800초와 같음)
import { newsRssUrl, parseNewsRss, type NewsArticle } from '@/lib/external/rss'

/** 기사 목록. 받지 못하면 null (화면은 검색 링크로 대신한다) */
export async function fetchNews(q: string): Promise<NewsArticle[] | null> {
  try {
    const res = await fetch(newsRssUrl(q), { next: { revalidate: 1800 }, signal: AbortSignal.timeout(5000) })
    if (!res.ok) throw new Error(`RSS ${res.status}`)
    return parseNewsRss(await res.text())
  } catch (e) {
    console.error('[news] RSS 실패', e)
    return null
  }
}
