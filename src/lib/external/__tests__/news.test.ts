import { describe, expect, it } from 'vitest'
import { cleanText, newsQuery, toNewsItems } from '../news'

describe('네이버 뉴스 정리', () => {
  it('태그 제거 · 엔티티 복원 · 공백 정리', () => {
    expect(cleanText('<b>아반떼</b> &quot;신형&quot; &amp; 전기차 &lt;공개&gt;  &#39;첫&#39;')).toBe('아반떼 "신형" & 전기차 <공개> \'첫\'')
  })

  it('기사 → 제목 · 요약 · 원문 · 날짜(KST) · 언론사 도메인', () => {
    const items = toNewsItems({ items: [{
      title: '<b>아반떼</b> 연식별 사양', description: '편의 사양 &amp; 옵션', originallink: 'https://www.autonews.co.kr/a/1', link: 'https://n.news.naver.com/1',
      pubDate: 'Wed, 25 Nov 2026 23:30:00 +0900',
    }, { title: '원문 없음', description: '', originallink: '', link: 'https://n.news.naver.com/2', pubDate: 'Tue, 24 Nov 2026 16:00:00 +0000' }] })
    expect(items).toEqual([
      { id: 'https://www.autonews.co.kr/a/1', title: '아반떼 연식별 사양', summary: '편의 사양 & 옵션', url: 'https://www.autonews.co.kr/a/1', date: '11/25', source: 'autonews.co.kr' },
      { id: 'https://n.news.naver.com/2', title: '원문 없음', summary: '', url: 'https://n.news.naver.com/2', date: '11/25', source: 'n.news.naver.com' },
    ])
    expect(toNewsItems({ nope: 1 })).toBeNull()
  })

  it('탭 → 검색어', () => {
    expect(newsQuery('mine', '아반떼')).toBe('아반떼')
    expect(newsQuery('mine', null)).toBeNull()
    expect(newsQuery('new', '아반떼')).toBe('신차 출시')
    expect(newsQuery('general', null)).toBe('자동차')
  })
})
