// 주변 장소 지도 (설계 기능 카): 카테고리 탭 · 거리 표시 · 카카오 장소 검색 응답 정리. 화면 · 브라우저 공용 순수 함수
import type { FuelType } from '@/lib/domain/types'

export type MapCategoryKey = 'repair' | 'wash' | 'tire' | 'gas' | 'ev' | 'parking'

/** 카카오 장소 검색: 주유소(OL7) · 주차장(PK6)은 카테고리 코드, 나머지는 카테고리 코드가 없어서 키워드 검색 */
export const MAP_CATEGORIES: { key: MapCategoryKey; label: string; keyword: string; code?: string; icon: string }[] = [
  { key: 'repair', label: '정비소', keyword: '자동차정비', icon: 'wrench' },
  { key: 'wash', label: '세차장', keyword: '세차장', icon: 'car' },
  { key: 'tire', label: '타이어', keyword: '타이어', icon: 'gauge' },
  { key: 'gas', label: '주유소', keyword: '주유소', code: 'OL7', icon: 'pin' },
  { key: 'ev', label: '전기차 충전소', keyword: '전기차 충전소', icon: 'pin' },
  { key: 'parking', label: '주차장', keyword: '주차장', code: 'PK6', icon: 'parking' },
]

/** 시드 map_keyword(정비소 · 타이어)와 탭 이름을 잇는다 */
const QUERY_TO_KEY: Record<string, MapCategoryKey> = { 정비소: 'repair', 세차장: 'wash', 타이어: 'tire', 주유소: 'gas', '전기차 충전소': 'ev', 충전소: 'ev', 주차장: 'parking' }

export function defaultCategory(fuel: FuelType | null): MapCategoryKey {
  return fuel === 'EV' ? 'ev' : 'repair'
}

export function categoryFromQuery(q: string | undefined, fuel: FuelType | null): MapCategoryKey {
  return (q && QUERY_TO_KEY[q]) || defaultCategory(fuel)
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`
}

export interface Place { id: string; name: string; distance: string; address: string; phone: string | null; url: string; lat: number; lng: number }

/** 카카오 Places 응답 문서 중 쓰는 칸 */
export interface KakaoPlaceDoc {
  id: string; place_name: string; distance: string; road_address_name: string; address_name: string; phone: string; place_url: string; x: string; y: string
}

export function toPlaces(docs: KakaoPlaceDoc[]): Place[] {
  return [...docs]
    .sort((a, b) => Number(a.distance) - Number(b.distance))
    .map((d) => ({
      id: d.id,
      name: d.place_name,
      distance: formatDistance(Number(d.distance)),
      address: d.road_address_name || d.address_name,
      phone: d.phone || null,
      url: d.place_url.replace(/^http:/, 'https:'),
      lat: Number(d.y),
      lng: Number(d.x),
    }))
}

/** 위치를 못 쓸 때 기준점 (설계: 서울시청) */
export const CITY_HALL = { lat: 37.5666805, lng: 126.9784147, label: '서울시청' }

/** 대략 국내 좌표인지 (기름값 · 세차장 자료는 국내만 있음). NaN 이면 false */
export const isInKorea = (lat: number, lng: number) => lat >= 33 && lat <= 39 && lng >= 124 && lng <= 132

/** 보이는 탭 (Figma 19:90 휘발유 4개 · 19:659 전기차는 충전소가 맨 앞, 세차장은 주유소 바로 뒤, 주차장은 Figma 에 없어 맨 뒤에 덧붙임). 차가 없으면 모두 */
export function categoriesFor(fuel: FuelType | null) {
  const keys: MapCategoryKey[] = fuel === 'EV' ? ['ev', 'repair', 'tire', 'wash', 'parking'] : fuel ? ['repair', 'tire', 'gas', 'wash', 'parking'] : ['repair', 'tire', 'gas', 'wash', 'ev', 'parking']
  return keys.map((k) => MAP_CATEGORIES.find((c) => c.key === k)!)
}
