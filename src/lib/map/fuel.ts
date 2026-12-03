// 주유소 기름값 (오피넷 「반경 내 주유소」 API). 좌표 변환 · 응답 정리 · 정렬. 화면 · 서버 공용 순수 함수
// 오피넷은 KATEC 좌표를 쓰므로 카카오 위경도(WGS84)와 서로 바꿔야 한다
import proj4 from 'proj4'
import type { FuelType } from '@/lib/domain/types'
import { formatDistance, type Place } from './places'

/** 오피넷 제품 코드: 휘발유 · 경유 · 자동차부탄 */
export const OPINET_PRODUCTS = { B027: '휘발유', D047: '경유', K015: 'LPG' } as const
export type OpinetProduct = keyof typeof OPINET_PRODUCTS

/** 내 차 연료 → 제품 코드. 하이브리드 · 차 없음은 휘발유, 전기차는 주유소 탭이 없다 */
export function productFor(fuel: FuelType | null): OpinetProduct | null {
  if (fuel === 'EV') return null
  return fuel === 'DIESEL' ? 'D047' : fuel === 'LPG' ? 'K015' : 'B027'
}

export function isOpinetProduct(v: string | null): v is OpinetProduct {
  return !!v && v in OPINET_PRODUCTS
}

// KATEC (오피넷 · 카카오 공통 정의, Bessel 타원체 + 한국 측지계 변환값)
const KATEC = '+proj=tmerc +lat_0=38 +lon_0=128 +k=0.9999 +x_0=400000 +y_0=600000 +ellps=bessel +units=m +no_defs +towgs84=-115.80,474.99,674.11,1.16,-2.31,-1.63,6.43'
const katec = proj4('WGS84', KATEC)

export function toKatec(lat: number, lng: number): { x: number; y: number } {
  const [x, y] = katec.forward([lng, lat])
  return { x, y }
}

export function fromKatec(x: number, y: number): { lat: number; lng: number } {
  const [lng, lat] = katec.inverse([x, y])
  return { lat, lng }
}

const BRANDS: Record<string, string> = {
  SKE: 'SK에너지', GSC: 'GS칼텍스', HDO: 'HD현대오일뱅크', SOL: 'S-OIL', RTE: '알뜰', RTX: '고속도로 알뜰', NHO: '농협 알뜰', E1G: 'E1', SKG: 'SK가스',
}

/** 오피넷 응답의 주유소 한 곳 (문서는 POLL_DIV_CD, 예시는 POLL_DIV_CO 라서 둘 다 받는다) */
export interface OpinetOil {
  UNI_ID: string; POLL_DIV_CD?: string; POLL_DIV_CO?: string; OS_NM: string; PRICE: number | string; DISTANCE: number | string; GIS_X_COOR: number | string; GIS_Y_COOR: number | string
}

/** 기름값이 붙은 주유소. 주소 · 전화는 오피넷 응답에 없다 */
export interface Station extends Place { price: number; meters: number; brand: string | null }

export function toStations(oils: OpinetOil[]): Station[] {
  return oils
    .filter((o) => Number(o.PRICE) > 0) // 가격을 안 올린 곳은 0 으로 온다
    .map((o) => {
      const { lat, lng } = fromKatec(Number(o.GIS_X_COOR), Number(o.GIS_Y_COOR))
      const meters = Number(o.DISTANCE)
      return {
        id: o.UNI_ID,
        name: o.OS_NM,
        distance: formatDistance(meters),
        address: '',
        phone: null,
        url: `https://map.kakao.com/link/map/${encodeURIComponent(o.OS_NM)},${lat},${lng}`,
        lat,
        lng,
        price: Number(o.PRICE),
        meters,
        brand: BRANDS[o.POLL_DIV_CD ?? o.POLL_DIV_CO ?? ''] ?? null,
      }
    })
}

/** 최저가를 찾을 반경. 오피넷은 한 번에 5km 까지라 10km 는 7번 나눠 부른다 */
export const RADII = [5, 10] as const
export type RadiusKm = (typeof RADII)[number]
export const isRadius = (v: number): v is RadiusKm => (RADII as readonly number[]).includes(v)

const API_RADIUS = 5000 // m (오피넷 최대)

/** 반경 radius(m) 원을 덮는 오피넷 호출 중심(KATEC, m 단위 평면). 5km 이하는 중심 하나,
 * 그보다 크면 중심 + 둘레 6곳(반지름 r 원은 반지름 r/2 원 7개로 덮인다: 바깥 중심은 r·√3/2 거리) */
export function coverCenters(x: number, y: number, radius: number): { x: number; y: number }[] {
  if (radius <= API_RADIUS) return [{ x, y }]
  const d = radius * Math.sqrt(3) / 2
  return [{ x, y }, ...Array.from({ length: 6 }, (_, i) => ({ x: x + d * Math.cos(i * Math.PI / 3), y: y + d * Math.sin(i * Math.PI / 3) }))]
}

/** 여러 번 부른 결과 합치기: 같은 주유소는 한 번, 거리는 실제 중심에서 다시 재고 반경 밖은 뺀다 */
export function mergeAround(oils: OpinetOil[], x: number, y: number, radius: number): OpinetOil[] {
  const seen = new Map<string, OpinetOil>()
  for (const o of oils) {
    const meters = Math.hypot(Number(o.GIS_X_COOR) - x, Number(o.GIS_Y_COOR) - y)
    if (meters <= radius && !seen.has(o.UNI_ID)) seen.set(o.UNI_ID, { ...o, DISTANCE: Math.round(meters * 10) / 10 })
  }
  return [...seen.values()]
}

export type StationSort = 'price' | 'distance'

/** 가격순(같으면 가까운 곳 먼저) · 거리순 */
export function sortStations(list: Station[], sort: StationSort): Station[] {
  return [...list].sort((a, b) => (sort === 'price' ? a.price - b.price || a.meters - b.meters : a.meters - b.meters))
}

export const formatPrice = (won: number) => `${won.toLocaleString('ko-KR')}원`
