import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchNews } from '../news'

afterEach(() => vi.unstubAllGlobals())

describe('소식 RSS 받기', () => {
  it('받으면 기사 목록, 30분 캐시로 요청', async () => {
    const fetch = vi.fn(async () => new Response('<item><title>새 소식 - 매체</title><link>https://a.example/1</link><source url="x">매체</source></item>'))
    vi.stubGlobal('fetch', fetch)
    expect(await fetchNews('K5')).toEqual([{ title: '새 소식', source: '매체', publishedAt: null, url: 'https://a.example/1' }])
    expect(fetch.mock.calls[0]).toMatchObject([expect.stringContaining('q=K5'), { next: { revalidate: 1800 } }])
  })

  it('오류 응답 · 네트워크 실패면 null (화면은 검색 링크로 대신)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })))
    expect(await fetchNews('K5')).toBeNull()
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('timeout') }))
    expect(await fetchNews('K5')).toBeNull()
  })
})
