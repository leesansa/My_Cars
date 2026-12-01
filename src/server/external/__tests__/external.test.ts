import { describe, expect, it, vi } from 'vitest'
import { fetchShop } from '../elevenst'
import { fetchNews } from '../naver-news'

describe('11번가 상품검색', () => {
  it('낮은 가격순으로 요청하고 EUC-KR 응답을 읽는다', async () => {
    // "엔진오일" 을 EUC-KR 바이트로 (테스트는 ASCII 로 대신하고 해독 경로만 확인)
    const body = new TextEncoder().encode('<ProductSearchResponse><Products><Product><ProductCode>1</ProductCode><ProductName>Oil</ProductName><SalePrice>1000</SalePrice><DetailPageUrl>http://www.11st.co.kr/p/1</DetailPageUrl></Product></Products></ProductSearchResponse>')
    const fetchFn = vi.fn(async () => new Response(body))
    const items = await fetchShop('엔진오일', 'k', fetchFn)
    expect(items.map((i) => i.price)).toEqual(['1,000원'])
    const url = new URL((fetchFn.mock.calls[0] as unknown as [string])[0])
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ apiCode: 'ProductSearch', keyword: '엔진오일', sortCd: 'L', key: 'k' })
  })

  it('키 없음 · 비 2xx · 형식 오류는 던진다 (캐시에 남지 않게)', async () => {
    await expect(fetchShop('q', undefined)).rejects.toThrow()
    await expect(fetchShop('q', 'k', async () => new Response('x', { status: 500 }))).rejects.toThrow()
    await expect(fetchShop('q', 'k', async () => new Response('<html>점검 중</html>'))).rejects.toThrow()
  })
})

describe('네이버 뉴스(API HUB)', () => {
  it('HUB 헤더 · 최신순으로 요청', async () => {
    const fetchFn = vi.fn(async () => Response.json({ items: [{ title: 't', description: 'd', originallink: 'https://a.com/1', link: '', pubDate: 'Wed, 25 Nov 2026 10:00:00 +0900' }] }))
    expect((await fetchNews('아반떼', { id: 'i', secret: 's' }, fetchFn)).map((n) => n.title)).toEqual(['t'])
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toContain('naverapihub.apigw.ntruss.com/search/v1/news')
    expect(new URL(url).searchParams.get('sort')).toBe('date')
    expect(init.headers).toMatchObject({ 'X-NCP-APIGW-API-KEY-ID': 'i', 'X-NCP-APIGW-API-KEY': 's' })
  })

  it('키 없음 · 401 · 형식 오류는 던진다', async () => {
    await expect(fetchNews('q', {})).rejects.toThrow()
    await expect(fetchNews('q', { id: 'i', secret: 's' }, async () => new Response('', { status: 401 }))).rejects.toThrow()
    await expect(fetchNews('q', { id: 'i', secret: 's' }, async () => Response.json({ error: 'x' }))).rejects.toThrow()
  })
})
