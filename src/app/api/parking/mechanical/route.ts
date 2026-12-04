// 지도 주차장 탭 (로그인 없이 열리는 /map 에서 부른다). 카카오 주차장 결과의 주소 → 기계식주차장 목록에 있는 곳의 종류
// POST { places: [{ id, name, road, jibun }] } → { mechanical: { [id]: 종류[] } }
import { mechanicalByPlace } from '@/server/external/parking'
import { HttpError, readJson, route } from '@/server/http'

const MAX_PLACES = 45 // 카카오 장소 검색 3쪽

type Item = { id: string; name: string; road: string; jibun: string }
const isText = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max
const isItem = (v: unknown): v is Item => {
  const o = v as Item | null
  return !!o && isText(o.id, 40) && isText(o.name, 200) && isText(o.road, 200) && isText(o.jibun, 200)
}

export const POST = route(async (request: Request) => {
  const places = ((await readJson(request)) as { places?: unknown } | null)?.places
  if (!Array.isArray(places) || places.length > MAX_PLACES || !places.every(isItem)) throw new HttpError(400, '주차장 목록이 올바르지 않습니다')
  return Response.json({ mechanical: mechanicalByPlace(places) })
})
