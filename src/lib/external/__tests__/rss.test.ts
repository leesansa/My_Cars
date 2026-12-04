import { describe, expect, it } from 'vitest'
import { articleDate, newsRssUrl, parseNewsRss } from '../rss'

const item = (title: string, link: string, pubDate = 'Thu, 03 Dec 2026 00:46:44 GMT', source = '교통뉴스') =>
  `<item><title>${title}</title><link>${link}</link><pubDate>${pubDate}</pubDate><description>&lt;a href="x"&gt;본문&lt;/a&gt;</description><source url="https://www.cartvnews.com">${source}</source></item>`

describe('구글 뉴스 RSS', () => {
  it('제목 끝 언론사를 떼고, 엔티티를 풀고, 날짜를 ISO 로', () => {
    const xml = `<rss><channel><title>채널</title>${item('&apos;연말 할인&apos; 싼타페 &amp; K5 - 교통뉴스', 'https://news.google.com/rss/articles/A?oc=5')}</channel></rss>`
    expect(parseNewsRss(xml)).toEqual([{
      title: "'연말 할인' 싼타페 & K5",
      source: '교통뉴스',
      publishedAt: '2026-12-03T00:46:44.000Z',
      url: 'https://news.google.com/rss/articles/A?oc=5',
    }])
  })

  it('https 가 아닌 링크 · 빈 제목은 버리고, 최신순 정렬(날짜 없음은 뒤), 개수 제한', () => {
    const xml = [
      item('위험', 'javascript:alert(1)'),
      item('', 'https://a.example/1'),
      item('날짜 없음', 'https://a.example/2', '???'),
      item('예전', 'https://a.example/3', 'Mon, 02 Jul 2026 00:00:00 GMT'),
      item('최근', 'https://a.example/4', 'Wed, 02 Dec 2026 00:00:00 GMT'),
    ].join('')
    const list = parseNewsRss(xml)
    expect(list.map((a) => a.title)).toEqual(['최근', '예전', '날짜 없음'])
    expect(list[2].publishedAt).toBeNull()
    expect(parseNewsRss(xml, 1).map((a) => a.title)).toEqual(['최근'])
  })

  it('검색어를 인코딩한 한국어 RSS 주소', () => {
    const url = new URL(newsRssUrl('신차 출시'))
    expect(url.searchParams.get('q')).toBe('신차 출시')
    expect(url.searchParams.get('hl')).toBe('ko')
  })

  it('날짜는 한국 시각으로 M/D', () => {
    expect(articleDate('2026-12-02T15:30:00.000Z')).toBe('12/3')
  })
})
