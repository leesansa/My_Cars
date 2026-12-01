// 차량용품 최저가: 11번가 OpenAPI 상품검색 (키 보호를 위해 서버에서만). 응답은 EUC-KR XML
// 캐시는 검색어마다 1시간(설계 11.3). 실패는 던져서 캐시에 남지 않게 한다(unstable_cache 는 던진 결과를 저장하지 않음)
import { unstable_cache } from 'next/cache'
import { parseElevenSt, type ShopItem } from '@/lib/external/shop'

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>
const URL_BASE = 'https://openapi.11st.co.kr/openapi/OpenApiService.tmall'

/** 캐시 없이 한 번 검색. 실패하면 던진다 */
export async function fetchShop(q: string, key: string | undefined, fetchFn: FetchFn = fetch): Promise<ShopItem[]> {
  if (!key) throw new Error('ELEVENST_API_KEY 없음')
  const url = `${URL_BASE}?${new URLSearchParams({ key, apiCode: 'ProductSearch', keyword: q, pageNum: '1', pageSize: '20', sortCd: 'L' })}`
  const res = await fetchFn(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) })
  if (!res.ok) throw new Error(`11번가 ${res.status}`)
  const xml = new TextDecoder('euc-kr').decode(await res.arrayBuffer())
  const items = parseElevenSt(xml)
  if (!items) throw new Error('11번가 응답 형식 오류')
  return items
}

const cachedShop = unstable_cache((q: string) => fetchShop(q, process.env.ELEVENST_API_KEY), ['shop-11st-v1'], { revalidate: 3600 })

export async function searchShop(q: string): Promise<{ ok: true; items: ShopItem[] } | { ok: false }> {
  try {
    return { ok: true, items: await cachedShop(q) }
  } catch (e) {
    console.warn('[shop] 검색 실패', e instanceof Error ? e.message : e)
    return { ok: false }
  }
}
