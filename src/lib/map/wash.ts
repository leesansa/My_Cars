// 지도 세차장 탭: 세차장 엑셀(scripts/wash-data.py 가 만든 JSON)에서 주변 세차장 · 요금 정리. 화면 · 서버 공용 순수 함수
// 요금은 세차 종류마다 기준이 달라(자동 · 손세차는 중형 세단, 셀프는 고압수 1회) 종류를 고른 뒤 그 안에서만 비교한다
import { formatDistance, type Place } from './places'

export const WASH_KINDS = { auto: '자동세차', hand: '손세차', self: '셀프세차' } as const
export type WashKind = keyof typeof WASH_KINDS
const KIND_ORDER: WashKind[] = ['auto', 'hand', 'self']

/** JSON 한 줄: [id, 이름, 주소, 전화, 위도, 경도, 자동, 손세차, 셀프] */
export type WashRow = [string, string, string, string | null, number, number, number | null, number | null, number | null]

export interface Wash extends Place { meters: number; prices: Partial<Record<WashKind, number>> }

/** 두 위경도 사이 거리(m, 구면) */
export function distanceM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = Math.PI / 180
  const a = Math.sin(((lat2 - lat1) * rad) / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(a))
}

/** 기준점에서 radius(m) 안의 세차장 */
export function nearbyWashRows(rows: WashRow[], lat: number, lng: number, radius: number): Wash[] {
  const out: Wash[] = []
  // 위도 1도 ≈ 111km: 위도 차이만으로도 반경을 넘는 곳은 삼각함수 계산 전에 거른다
  const maxLatDiff = radius / 111_000
  for (const [id, name, address, phone, la, ln, ...p] of rows) {
    if (Math.abs(la - lat) > maxLatDiff) continue
    const meters = distanceM(lat, lng, la, ln)
    if (meters > radius) continue
    const prices: Wash['prices'] = {}
    KIND_ORDER.forEach((k, i) => { if (p[i] != null) prices[k] = p[i]! })
    out.push({
      id, name, address, phone, lat: la, lng: ln, meters, prices,
      distance: formatDistance(meters),
      url: `https://map.kakao.com/link/map/${encodeURIComponent(name)},${la},${ln}`,
    })
  }
  return out
}

/** 최저가순: 고른 종류의 요금이 있는 곳을 싼 순(같으면 가까운 곳)으로 먼저, 나머지는 거리순. 거리순: 모두 거리순 */
export function sortWashes(list: Wash[], sort: 'price' | 'distance', kind: WashKind): Wash[] {
  const byDistance = (a: Wash, b: Wash) => a.meters - b.meters
  if (sort === 'distance') return [...list].sort(byDistance)
  const priced = list.filter((w) => w.prices[kind] != null).sort((a, b) => a.prices[kind]! - b.prices[kind]! || byDistance(a, b))
  return [...priced, ...list.filter((w) => w.prices[kind] == null).sort(byDistance)]
}

/** 알려진 요금 한 줄: "자동세차 3,000원 · 셀프세차 2,000원" (없으면 빈 문자열) */
export function washPrices(prices: Wash['prices']): string {
  return KIND_ORDER.filter((k) => prices[k] != null).map((k) => `${WASH_KINDS[k]} ${prices[k]!.toLocaleString('ko-KR')}원`).join(' · ')
}
