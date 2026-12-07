// 지도 북마크: 북마크할 수 있는 종류 · 저장 전 검사 · 지도 목록용 변환 (화면 · 서버 공용 순수 함수)
import { formatDistance, isInKorea, MAP_CATEGORIES, type MapCategoryKey, type Place } from './places'
import { distanceM } from './wash'

/** 북마크는 정비소 · 주유소 · 세차장 · 주차장만 (종류별로 따로 모은다) */
export const BOOKMARK_CATEGORIES = ['repair', 'gas', 'wash', 'parking'] as const satisfies readonly MapCategoryKey[]
export type BookmarkCategory = (typeof BOOKMARK_CATEGORIES)[number]

export const isBookmarkCategory = (c: unknown): c is BookmarkCategory => BOOKMARK_CATEGORIES.includes(c as BookmarkCategory)

export const categoryLabel = (c: BookmarkCategory) => MAP_CATEGORIES.find((m) => m.key === c)!.label

/** 저장되는 장소 정보 (외부 장소 id 라 다시 찾지 않고 보여 줄 수 있게 이름 · 주소 · 좌표를 함께 둔다) */
export interface BookmarkInput { category: BookmarkCategory; placeId: string; name: string; address: string; phone: string | null; url: string; lat: number; lng: number }
export interface Bookmark extends BookmarkInput { id: string }

const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null)

/** 화면에서 온 값 검사. 링크는 https 만 (설정 화면에서 그대로 href 로 쓴다) */
export function parseBookmark(v: unknown): BookmarkInput | null {
  const o = (v ?? {}) as Record<string, unknown>
  const placeId = text(o.placeId, 100)
  const name = text(o.name, 200)
  const address = typeof o.address === 'string' && o.address.length <= 300 ? o.address.trim() : null
  const phone = o.phone == null || o.phone === '' ? null : text(o.phone, 40)
  const url = text(o.url, 500)
  const { lat, lng } = o as { lat: number; lng: number }
  if (!isBookmarkCategory(o.category) || !placeId || !name || address == null || (o.phone && !phone)) return null
  if (!url?.startsWith('https://') || typeof lat !== 'number' || typeof lng !== 'number' || !isInKorea(lat, lng)) return null
  return { category: o.category, placeId, name, address, phone, url, lat, lng }
}

/** '북마크만 보기': 그 종류의 북마크를 지금 기준점에서 가까운 순으로 (멀리 있어도 모두 보여 준다) */
export function bookmarksNear(list: Bookmark[], category: MapCategoryKey, lat: number, lng: number): Place[] {
  return list
    .filter((b) => b.category === category)
    .map((b) => ({ b, m: distanceM(lat, lng, b.lat, b.lng) }))
    .sort((x, y) => x.m - y.m)
    .map(({ b, m }) => ({ id: b.placeId, name: b.name, distance: formatDistance(m), address: b.address, phone: b.phone, url: b.url, lat: b.lat, lng: b.lng }))
}
