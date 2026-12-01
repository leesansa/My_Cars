// 차량 소식 (설계 기능 파)을 외부 뉴스 검색 링크로 (계획 7).
// 네이버 뉴스 검색은 NAVER API HUB 로 옮겨졌고 결제수단 등록이 필요해서, 키 없이 각 사이트의 최신순 검색 결과를 새 창으로 연다
const MAX_QUERY = 50

export interface SearchLink { name: string; desc: string; url: string }

const enc = encodeURIComponent

export type NewsTab = 'mine' | 'new' | 'general'
export const NEWS_TABS: { key: NewsTab; label: string }[] = [
  { key: 'mine', label: '내 차 소식' },
  { key: 'new', label: '신차 출시' },
  { key: 'general', label: '자동차 일반' },
]

/** 탭별 검색어. 내 차 소식은 차가 없으면 null (화면은 "차량을 등록하면…") */
export function newsQuery(tab: NewsTab, model: string | null): string | null {
  if (tab === 'mine') return model
  return tab === 'new' ? '신차 출시' : '자동차'
}

export function newsLinks(q: string): SearchLink[] {
  const s = enc(q.slice(0, MAX_QUERY))
  return [
    { name: '네이버 뉴스', desc: '최신 기사부터 보여 줘요.', url: `https://search.naver.com/search.naver?where=news&query=${s}&sort=1` },
    { name: '다음 뉴스', desc: '최신 기사부터 보여 줘요.', url: `https://search.daum.net/search?w=news&q=${s}&sort=recency` },
    { name: '구글 뉴스', desc: '국내외 매체 기사를 함께 볼 수 있어요.', url: `https://news.google.com/search?q=${s}&hl=ko&gl=KR&ceid=KR:ko` },
  ]
}
