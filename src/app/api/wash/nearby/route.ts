// 지도 세차장 탭 (로그인 없이 열리는 /map 에서 부른다). ?lat&lng → 반경 5km 세차장과 종류별 요금
import { isInKorea } from '@/lib/map/places'
import { nearbyWashes } from '@/server/external/carwash'
import { HttpError, route } from '@/server/http'

export const GET = route(async (request: Request) => {
  const q = new URL(request.url).searchParams
  const lat = Number(q.get('lat'))
  const lng = Number(q.get('lng'))
  if (!isInKorea(lat, lng)) throw new HttpError(400, '위치 값이 올바르지 않습니다')
  return Response.json({ washes: nearbyWashes(lat, lng) })
})
