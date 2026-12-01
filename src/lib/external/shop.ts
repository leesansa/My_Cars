// 차량용품 최저가 (설계 기능 타): 11번가 OpenAPI 상품검색(XML) 응답을 화면용으로 정리.
// 네이버 쇼핑 검색 API 가 2026-07-31 종료돼서 11번가로 바꿨다 (계획 7)
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" }

/** 태그를 지우고 HTML 엔티티를 되돌린다 (상품명에 &amp; · <b> 등이 섞여 온다) */
export function cleanText(s: string): string {
  return s
    .replace(/<[^>]*>/g, '')
    .replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
      if (ENTITIES[e.toLowerCase()]) return ENTITIES[e.toLowerCase()]
      if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
      return m
    })
    .replace(/\s+/g, ' ')
    .trim()
}

export interface ShopItem { id: string; title: string; url: string; image: string; price: string; mall: string }

const MAX_QUERY = 50

/** "아반떼 CN7 엔진오일" (차종이 없으면 키워드만), 50자까지 */
export function shopQuery(keyword: string, model: string | null): string {
  return [model, keyword].filter(Boolean).join(' ').trim().slice(0, MAX_QUERY)
}

/** <Tag>값</Tag> 또는 <Tag><![CDATA[값]]></Tag> */
function field(block: string, tag: string): string {
  const m = block.match(new RegExp(String.raw`<${tag}>\s*(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))\s*</${tag}>`))
  return cleanText(m?.[1] ?? m?.[2] ?? '')
}

const https = (u: string) => u.replace(/^http:\/\//, 'https://')

/** 형식이 틀리면 null(실패로 보여 줌), 상품이 없으면 [] */
export function parseElevenSt(xml: string): ShopItem[] | null {
  if (!xml.includes('<ProductSearchResponse')) return null
  const items = [...xml.matchAll(/<Product>([\s\S]*?)<\/Product>/g)].map(([, b]) => {
    const value = Number(field(b, 'SalePrice') || field(b, 'ProductPrice'))
    return {
      id: field(b, 'ProductCode'),
      title: field(b, 'ProductName'),
      url: https(field(b, 'DetailPageUrl')),
      image: https(field(b, 'ProductImage')),
      value,
      mall: field(b, 'Seller') || '11번가',
    }
  })
  return items
    .filter((i) => i.title && i.url && Number.isFinite(i.value) && i.value > 0)
    .sort((a, b) => a.value - b.value)
    .map(({ value, ...i }) => ({ ...i, price: `${value.toLocaleString('ko-KR')}원` }))
}
