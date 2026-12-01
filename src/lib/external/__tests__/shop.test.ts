import { describe, expect, it } from 'vitest'
import { shopLinks, shopQuery } from '../shop'

describe('차량용품 검색', () => {
  it('차종과 정비 키워드를 조합한다', () => {
    expect(shopQuery('엔진오일', '아반떼 CN7')).toBe('아반떼 CN7 엔진오일')
    expect(shopQuery('엔진오일', null)).toBe('엔진오일')
    expect(shopQuery('가'.repeat(60), null)).toHaveLength(50)
  })

  it('각 쇼핑몰에 특수문자가 섞인 검색어를 그대로 전달한다', () => {
    const q = '아반떼 & 필터 + 5W/30'
    const urls = shopLinks(q).map(link => new URL(link.url))
    expect(urls.map(url => url.hostname)).toEqual(['search.shopping.naver.com', 'search.11st.co.kr', 'www.coupang.com'])
    expect(urls[0].searchParams.get('query')).toBe(q)
    expect(decodeURIComponent(urls[1].pathname)).toBe('/Search.tmall/kw/' + q)
    expect(urls[2].searchParams.get('q')).toBe(q)
  })
})
