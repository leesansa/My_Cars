'use client'
// 카카오맵 SDK(+services)를 브라우저에서 불러 지도 · 장소 검색 · 내 위치를 다룬다 (설계 기능 카, 11.1)
// 화면(MapView)은 그리기만 하고, 지도 객체 · 검색 상태는 여기서 관리한다
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { type OpinetProduct, type RadiusKm, sortStations, type Station, type StationSort } from '@/lib/map/fuel'
import { type Bookmark, bookmarksNear } from '@/lib/map/bookmarks'
import { isMechanical, type Parking } from '@/lib/map/parking'
import { sortWashes, type Wash, type WashKind } from '@/lib/map/wash'
import { CITY_HALL, type KakaoPlaceDoc, MAP_CATEGORIES, type MapCategoryKey, type Place, toPlaces } from '@/lib/map/places'

// SDK 는 타입을 제공하지 않아서 쓰는 곳만 느슨하게 둔다
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Kakao = any
declare global {
  interface Window { kakao?: Kakao }
}

const SDK_ID = 'kakao-map-sdk'
const RADIUS = 5000 // m
const MAX_PLACES = 15
const NO_PLACES: Place[] = [] // 매 렌더 새 배열이면 마커를 계속 다시 그린다

type SdkState = 'loading' | 'ready' | 'failed'
type ListState = 'loading' | 'ok' | 'empty' | 'error'
interface Center { lat: number; lng: number; label: string; mine: boolean }

/** 응답이 2xx 가 아니면 실패로 (부르는 쪽이 카카오 목록으로 대신한다) */
const getJson = (r: Response) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))

const searchKey = (c: Center, category: string, radius: number) => `${c.lat},${c.lng},${category}${category === 'gas' ? `,${radius}` : ''}`

function loadSdk(appKey: string): Promise<Kakao> {
  return new Promise((resolve, reject) => {
    if (window.kakao?.maps?.services) return resolve(window.kakao)
    document.getElementById(SDK_ID)?.remove()
    const s = document.createElement('script')
    s.id = SDK_ID
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&libraries=services&autoload=false`
    s.onload = () => (window.kakao?.maps ? window.kakao.maps.load(() => resolve(window.kakao)) : reject(new Error('sdk')))
    s.onerror = () => reject(new Error('sdk'))
    document.head.appendChild(s)
  })
}

/** prod: 주유소 탭에서 오피넷 기름값을 붙일 제품 코드(없으면 카카오 거리순만). sort · radius: 요금이 있을 때의 정렬 · 주유소 반경(km). washKind: 세차장 최저가순의 세차 종류. noMech: 주차장에서 기계식으로 확인된 곳을 뺀다. pinned: '북마크만 보기'면 내 북마크 (검색 결과 대신 보여 준다) */
export function useKakaoMap(category: MapCategoryKey, prod: OpinetProduct | null, sort: StationSort, radius: RadiusKm, washKind: WashKind, noMech: boolean, pinned: Bookmark[] | null) {
  const boxRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<Kakao>(null)
  const overlaysRef = useRef<Kakao[]>([])
  const [loaded, setLoaded] = useState<SdkState>('loading')
  const [attempt, setAttempt] = useState(0)
  const [center, setCenter] = useState<Center | null>(null)
  const [locDenied, setLocDenied] = useState(false)
  // 검색 결과는 어떤 (중심, 탭)에 대한 것인지 함께 둔다 → 바뀌면 결과가 올 때까지 '불러오는 중'
  // stations · washes: 요금이 붙은 목록(오피넷 기름값 · 세차장 엑셀, 반경 안 전부). 있으면 places 대신 이것을 정렬해 보여 준다
  // mech: 주차장 기계식 여부를 붙였는지 (실패하면 없음 → 「기계식 빼고 보기」를 숨긴다)
  const [result, setResult] = useState<{ key: string; places: Place[]; stations?: Station[]; washes?: Wash[]; mech?: boolean; status: ListState }>({ key: '', places: [], status: 'loading' })
  const [picked, setPicked] = useState<{ key: string; id: string } | null>(null)
  const [searchError, setSearchError] = useState<string | null>(null)
  // 사용자가 지도를 끌어 옮겼을 때의 검색 중심 → 지금 중심과 같으면 「이 지역에서 다시 검색」을 보여 준다 (중심이 바뀌면 저절로 숨음)
  const centerRef = useRef<Center | null>(null)
  const [draggedFrom, setDraggedFrom] = useState<Center | null>(null)
  useEffect(() => {
    centerRef.current = center
  }, [center])

  // 1) SDK 불러오기 (키가 없거나 도메인이 등록되지 않으면 실패)
  const appKey = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY
  const sdk: SdkState = appKey ? loaded : 'failed'
  useEffect(() => {
    if (!appKey) return
    let alive = true
    loadSdk(appKey).then(() => alive && setLoaded('ready'), () => alive && setLoaded('failed'))
    return () => {
      alive = false
    }
  }, [appKey, attempt])

  // 2) 내 위치 (거부 · 실패하면 서울시청)
  const locate = useCallback(() => {
    navigator.geolocation?.getCurrentPosition(
      (p) => {
        setLocDenied(false)
        setCenter({ lat: p.coords.latitude, lng: p.coords.longitude, label: '내 위치', mine: true })
      },
      () => {
        setLocDenied(true)
        setCenter((c) => c ?? { ...CITY_HALL, mine: false })
      },
      { timeout: 8000, maximumAge: 60_000 },
    )
  }, [])
  useEffect(() => {
    // 위치 기능이 없는 브라우저는 실패 콜백처럼 서울시청으로 (콜백 안에서 상태를 바꿔 렌더가 겹치지 않게)
    if ('geolocation' in navigator) locate()
    else queueMicrotask(() => {
      setLocDenied(true)
      setCenter({ ...CITY_HALL, mine: false })
    })
  }, [locate])

  // 3) 지도 만들기 · 중심 옮기기
  useEffect(() => {
    if (sdk !== 'ready' || !center || !boxRef.current) return
    const k = window.kakao
    const pos = new k.maps.LatLng(center.lat, center.lng)
    if (!mapRef.current) {
      mapRef.current = new k.maps.Map(boxRef.current, { center: pos, level: 5 })
      k.maps.event.addListener(mapRef.current, 'dragend', () => setDraggedFrom(centerRef.current))
    } else mapRef.current.setCenter(pos)
  }, [sdk, center])

  // 지도 상자 크기가 바뀌면(화면 회전 · 창 크기) 다시 그리고 중심을 맞춘다 (카카오맵은 스스로 맞추지 않음)
  useEffect(() => {
    const box = boxRef.current
    if (sdk !== 'ready' || !box || !center) return
    const ro = new ResizeObserver(() => {
      const m = mapRef.current
      if (!m) return
      m.relayout()
      m.setCenter(new window.kakao.maps.LatLng(center.lat, center.lng))
    })
    ro.observe(box)
    return () => ro.disconnect()
  }, [sdk, center])

  // 4) 장소 검색 (중심 · 탭이 바뀔 때마다)
  useEffect(() => {
    if (sdk !== 'ready' || !center) return
    const k = window.kakao
    const ps = new k.maps.services.Places()
    const cat = MAP_CATEGORIES.find((c) => c.key === category)!
    const opts = { location: new k.maps.LatLng(center.lat, center.lng), radius: RADIUS, sort: k.maps.services.SortBy.DISTANCE }
    let alive = true
    const key = searchKey(center, category, radius)
    const done = (data: KakaoPlaceDoc[], status: string) => {
      if (!alive) return
      if (status === k.maps.services.Status.OK) setResult({ key, places: toPlaces(data).slice(0, MAX_PLACES), status: 'ok' })
      else setResult({ key, places: [], status: status === k.maps.services.Status.ZERO_RESULT ? 'empty' : 'error' })
    }
    // 주차장: 기계식을 빼도 목록이 차도록 3쪽(최대 45곳)을 불러 기계식 여부를 붙인 뒤 한 번에 보여 준다. 붙이기에 실패하면 표시 없이 그대로
    const parking = () => {
      const page = (n: number) => new Promise<KakaoPlaceDoc[] | null>((res) => ps.categorySearch(cat.code, (d: KakaoPlaceDoc[], s: string) =>
        res(s === k.maps.services.Status.OK ? d : s === k.maps.services.Status.ZERO_RESULT ? [] : null), { ...opts, page: n }))
      Promise.all([1, 2, 3].map(page)).then((lists) => {
        if (!alive) return
        if (lists[0] === null) return setResult({ key, places: [], status: 'error' })
        const docs = new Map(lists.flatMap((l) => l ?? []).map((d) => [d.id, d])) // 마지막 쪽을 넘기면 같은 곳이 다시 올 수 있다
        if (!docs.size) return setResult({ key, places: [], status: 'empty' })
        const found = toPlaces([...docs.values()])
        fetch('/api/parking/mechanical', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ places: found.map((p) => ({ id: p.id, name: p.name, road: docs.get(p.id)!.road_address_name, jibun: docs.get(p.id)!.address_name })) }),
        })
          .then(getJson)
          .then(
            (b: { mechanical: Record<string, string[]> }) => alive && setResult({ key, places: found.map((p): Parking => ({ ...p, mechanical: b.mechanical[p.id] ?? null })), mech: true, status: 'ok' }),
            () => alive && setResult({ key, places: found.slice(0, MAX_PLACES), status: 'ok' }),
          )
      })
    }
    const kakao = () => (cat.code ? ps.categorySearch(cat.code, done, opts) : ps.keywordSearch(cat.keyword, done, opts))
    // 주유소: 오피넷 기름값을 먼저 부르고, 키가 없거나 실패하면 카카오 거리순 목록으로
    if (category === 'gas' && prod) {
      fetch(`/api/fuel/nearby?${new URLSearchParams({ lat: String(center.lat), lng: String(center.lng), prod, radius: String(radius) })}`)
        .then(getJson)
        .then((b: { stations: Station[] }) => alive && setResult({ key, places: [], stations: b.stations, status: b.stations.length ? 'ok' : 'empty' }))
        .catch(() => alive && kakao())
    } else if (category === 'wash') {
      fetch(`/api/wash/nearby?${new URLSearchParams({ lat: String(center.lat), lng: String(center.lng) })}`)
        .then(getJson)
        .then((b: { washes: Wash[] }) => alive && setResult({ key, places: [], washes: b.washes, status: b.washes.length ? 'ok' : 'empty' }))
        .catch(() => alive && kakao())
    } else if (category === 'parking') parking()
    else kakao()
    return () => {
      alive = false
    }
  }, [sdk, center, category, prod, radius])

  const currentKey = center ? searchKey(center, category, radius) : ''
  const fresh = result.key === currentKey
  const stations = fresh ? result.stations : undefined
  const washes = fresh ? result.washes : undefined
  const mechKnown = !pinned && fresh && !!result.mech
  const places = useMemo((): (Place | Station | Wash | Parking)[] => (
    pinned ? (center ? bookmarksNear(pinned, category, center.lat, center.lng) : NO_PLACES)
      : stations ? sortStations(stations, sort).slice(0, MAX_PLACES)
      : washes ? sortWashes(washes, sort, washKind).slice(0, MAX_PLACES)
        : !fresh ? NO_PLACES
          : (mechKnown && noMech ? result.places.filter((p) => !isMechanical(p)) : result.places).slice(0, MAX_PLACES)
  ), [pinned, center, category, stations, washes, sort, washKind, fresh, mechKnown, noMech, result.places])
  const list: ListState = pinned ? (!center ? 'loading' : places.length ? 'ok' : 'empty') : fresh ? result.status : 'loading'
  const selected = picked?.key === currentKey ? picked.id : null

  // 5) 마커: 번호 원(선택한 곳은 채움) + 내 위치 점
  useEffect(() => {
    if (sdk !== 'ready' || !mapRef.current || !center) return
    const k = window.kakao
    overlaysRef.current.forEach((o) => o.setMap(null))
    const pin = (lat: number, lng: number, html: string, z: number) =>
      new k.maps.CustomOverlay({ map: mapRef.current, position: new k.maps.LatLng(lat, lng), content: html, yAnchor: 0.5, zIndex: z })
    overlaysRef.current = [
      ...(center.mine ? [pin(center.lat, center.lng, '<span class="map__me" aria-hidden="true"></span>', 1)] : []),
      ...places.map((p, i) => pin(p.lat, p.lng, `<span class="map__marker${p.id === selected ? ' is-on' : ''}" aria-hidden="true">${i + 1}</span>`, p.id === selected ? 3 : 2)),
    ]
  }, [sdk, center, places, selected])

  // 기름값 목록은 가격순이라 싼 곳이 지도 첫 범위(약 2km) 밖에 있다 → 중심과 목록 주유소가 모두 보이게 맞춘다 (북마크도 멀리 있을 수 있어 같게)
  const priced = !pinned && (!!stations || !!washes)
  const fit = priced || !!pinned
  useEffect(() => {
    if (sdk !== 'ready' || !mapRef.current || !center || !fit || !places.length) return
    const k = window.kakao
    const bounds = new k.maps.LatLngBounds()
    bounds.extend(new k.maps.LatLng(center.lat, center.lng))
    places.forEach((p) => bounds.extend(new k.maps.LatLng(p.lat, p.lng)))
    mapRef.current.setBounds(bounds, 32, 32, 32, 32) // 가장자리 번호 원이 잘리지 않게 여백
  }, [sdk, center, places, fit])

  /** 주소 · 지역으로 검색 위치 바꾸기: 주소 검색 → 없으면 장소 키워드 첫 결과 */
  const searchArea = useCallback((q: string) => {
    const text = q.trim()
    if (!text || sdk !== 'ready') return
    const k = window.kakao
    setSearchError(null)
    const go = (lat: number, lng: number) => setCenter({ lat, lng, label: text, mine: false })
    new k.maps.services.Geocoder().addressSearch(text, (res: { x: string; y: string }[], status: string) => {
      if (status === k.maps.services.Status.OK) return go(Number(res[0].y), Number(res[0].x))
      new k.maps.services.Places().keywordSearch(text, (docs: KakaoPlaceDoc[], s2: string) => {
        if (s2 === k.maps.services.Status.OK) return go(Number(docs[0].y), Number(docs[0].x))
        setSearchError('검색 결과가 없어요. 주소나 동네 이름으로 다시 검색해 주세요.')
      })
    })
  }, [sdk])

  /** 지금 보고 있는 지도 중심에서 다시 검색 */
  const searchHere = useCallback(() => {
    const c = mapRef.current?.getCenter()
    if (c) setCenter({ lat: c.getLat(), lng: c.getLng(), label: '지도에서 고른 위치', mine: false })
  }, [])
  const moved = !!center && draggedFrom === center

  const select = useCallback((p: Place) => {
    setPicked({ key: currentKey, id: p.id })
    mapRef.current?.panTo(new window.kakao.maps.LatLng(p.lat, p.lng))
  }, [currentKey])

  const zoom = useCallback((delta: number) => {
    const m = mapRef.current
    if (m) m.setLevel(m.getLevel() + delta, { animate: true })
  }, [])

  const retry = useCallback(() => {
    mapRef.current = null
    setLoaded('loading')
    setAttempt((a) => a + 1)
  }, [])

  return { boxRef, sdk, center, locDenied, places, priced, mechKnown, list, selected, searchError, moved, locate, searchArea, searchHere, select, zoom, retry }
}
