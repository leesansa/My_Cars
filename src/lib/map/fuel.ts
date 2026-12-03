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

export type StationSort = 'price' | 'distance'

/** 가격순(같으면 가까운 곳 먼저) · 거리순 */
export function sortStations(list: Station[], sort: StationSort): Station[] {
  return [...list].sort((a, b) => (sort === 'price' ? a.price - b.price || a.meters - b.meters : a.meters - b.meters))
}

export const formatPrice = (won: number) => `${won.toLocaleString('ko-KR')}원`
