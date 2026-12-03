// 오피넷 「반경 내 주유소」 API (https://www.opinet.co.kr/api/aroundAll.do). 인증키는 서버에만 둔다
import { toKatec, toStations, type OpinetOil, type OpinetProduct, type Station } from '@/lib/map/fuel'
import { HttpError } from '@/server/http'

const RADIUS = 5000 // m (오피넷 최대)

/** 반경 5km 안 주유소 전부(가격순). 키가 없으면 503 → 화면은 카카오 거리순 목록으로 돌아간다 */
export async function nearbyStations(lat: number, lng: number, prod: OpinetProduct, key = process.env.OPINET_API_KEY): Promise<Station[]> {
  if (!key) throw new HttpError(503, '기름값 정보를 쓸 수 없습니다')
  const { x, y } = toKatec(lat, lng)
  const url = new URL('https://www.opinet.co.kr/api/aroundAll.do')
  url.search = new URLSearchParams({ certkey: key, out: 'json', x: x.toFixed(1), y: y.toFixed(1), radius: String(RADIUS), sort: '1', prodcd: prod }).toString()
  // 기름값은 하루 몇 번 바뀌는 정도라 10분 캐시 (호출 한도 절약)
  const res = await fetch(url, { next: { revalidate: 600 }, signal: AbortSignal.timeout(5000) }).catch(() => null)
  if (!res?.ok) throw new HttpError(502, '기름값 정보를 불러오지 못했습니다')
  const body = (await res.json().catch(() => null)) as { RESULT?: { OIL?: OpinetOil[] } } | null
  if (!body?.RESULT) throw new HttpError(502, '기름값 정보를 불러오지 못했습니다')
  return toStations(body.RESULT.OIL ?? [])
}
