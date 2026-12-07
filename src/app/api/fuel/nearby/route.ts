// 지도 주유소 탭의 기름값 (로그인 없이 열리는 /map 에서 부른다). ?lat&lng&prod=B027|D047|K015&radius=5|10
import { isOpinetProduct, isRadius } from '@/lib/map/fuel'
import { isInKorea } from '@/lib/map/places'
import { nearbyStations } from '@/server/external/opinet'
import { HttpError, route } from '@/server/http'

export const GET = route(async (request: Request) => {
  const q = new URL(request.url).searchParams
  // 같은 동네(약 100m)는 같은 캐시를 쓰도록 소수 셋째 자리로 맞춘다
  const lat = Math.round(Number(q.get('lat')) * 1000) / 1000
  const lng = Math.round(Number(q.get('lng')) * 1000) / 1000
  const prod = q.get('prod')
  const radius = Number(q.get('radius') ?? 5)
  // 국내 좌표만 (오피넷은 국내 주유소만 있음)
  if (!isInKorea(lat, lng) || !isOpinetProduct(prod) || !isRadius(radius)) throw new HttpError(400, '위치나 연료 값이 올바르지 않습니다')
  return Response.json({ stations: await nearbyStations(lat, lng, prod, radius) })
})
