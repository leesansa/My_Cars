import { describe, expect, it } from 'vitest'
import { newsLinks, newsQuery } from '../links'

import { searchTerm } from '../query'

describe('검색어 처리', () => {
  it('반복된 매개변수의 첫 값을 쓰고 마지막 이모지를 온전히 보존한다', () => {
    const term = '가'.repeat(49) + '🚗'
    expect(searchTerm(['  ' + term + '나', '다른 값'])).toBe(term)
    expect(new URL(newsLinks(term)[0].url).searchParams.get('query')).toBe(term)
  })
})

describe('소식 검색 링크', () => {
  it('탭 → 검색어 (내 차 소식은 차가 없으면 null)', () => {
    expect(newsQuery('mine', '아반떼')).toBe('아반떼')
    expect(newsQuery('mine', null)).toBeNull()
    expect(newsQuery('new', '아반떼')).toBe('신차 출시')
    expect(newsQuery('general', null)).toBe('자동차')
  })

  it('네이버 · 다음 · 구글 뉴스 최신순', () => {
    const links = newsLinks('신차 출시')
    expect(links.map((l) => l.name)).toEqual(['네이버 뉴스', '다음 뉴스', '구글 뉴스'])
    expect(new URL(links[0].url).searchParams.get('query')).toBe('신차 출시')
    expect(new URL(links[0].url).searchParams.get('sort')).toBe('1')
  })
})
