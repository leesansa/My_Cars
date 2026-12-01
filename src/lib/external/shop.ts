import type { SearchLink } from './links'

import { searchTerm } from './query'

/** "아반떼 CN7 엔진오일" (차종이 없으면 키워드만), 50자까지 */
export function shopQuery(keyword: string, model: string | null): string {
  return searchTerm([model, keyword].filter(Boolean).join(' '))
}

export function shopLinks(q: string): SearchLink[] {
  const term = encodeURIComponent(q)
  return [
    { name: '네이버쇼핑', desc: '여러 판매처의 가격을 비교해요.', url: 'https://search.shopping.naver.com/search/all?query=' + term },
    { name: '11번가', desc: '상품 가격과 배송 조건을 확인해요.', url: 'https://search.11st.co.kr/Search.tmall/kw/' + term },
    { name: '쿠팡', desc: '상품 가격과 배송 조건을 확인해요.', url: 'https://www.coupang.com/np/search?q=' + term },
  ]
}
