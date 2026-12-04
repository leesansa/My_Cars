import { describe, expect, it } from 'vitest'
import { categoriesFor, categoryFromQuery, defaultCategory, formatDistance, MAP_CATEGORIES, toPlaces } from '../places'

describe('지도 카테고리', () => {
  it('전기차면 충전소, 아니면 정비소가 기본', () => {
    expect(defaultCategory('EV')).toBe('ev')
    expect(defaultCategory('GASOLINE')).toBe('repair')
    expect(defaultCategory(null)).toBe('repair')
  })

  it('상세에서 넘어온 키워드 → 탭 (모르면 기본)', () => {
    expect(categoryFromQuery('타이어', 'GASOLINE')).toBe('tire')
    expect(categoryFromQuery('정비소', 'EV')).toBe('repair')
    expect(categoryFromQuery('아무거나', 'EV')).toBe('ev')
    expect(categoryFromQuery(undefined, null)).toBe('repair')
  })

  it('탭 목록: 전기차는 충전소가 맨 앞, 세차장은 주유소 뒤, 주차장은 맨 뒤, 차가 없으면 여섯 개', () => {
    expect(categoriesFor('EV').map((c) => c.key)).toEqual(['ev', 'repair', 'tire', 'wash', 'parking'])
    expect(categoriesFor('DIESEL').map((c) => c.key)).toEqual(['repair', 'tire', 'gas', 'wash', 'parking'])
    expect(categoriesFor(null).map((c) => c.key)).toEqual(['repair', 'tire', 'gas', 'wash', 'ev', 'parking'])
    expect(categoriesFor(null)).toHaveLength(6)
  })

  it('주유소 · 주차장은 카카오 카테고리 코드, 나머지는 키워드 검색', () => {
    expect(MAP_CATEGORIES.find((c) => c.key === 'gas')).toMatchObject({ code: 'OL7' })
    expect(MAP_CATEGORIES.find((c) => c.key === 'parking')).toMatchObject({ code: 'PK6' })
    expect(categoryFromQuery('주차장', 'EV')).toBe('parking')
    expect(MAP_CATEGORIES.find((c) => c.key === 'repair')).toMatchObject({ keyword: '자동차정비' })
  })
})

describe('거리 · 장소 정리', () => {
  it('1km 미만은 m, 이상은 km 소수 한 자리 (Figma 200 m · 1.1 km)', () => {
    expect(formatDistance(200)).toBe('200 m')
    expect(formatDistance(999)).toBe('999 m')
    expect(formatDistance(1000)).toBe('1.0 km')
    expect(formatDistance(1149)).toBe('1.1 km')
  })

  it('카카오 응답 → 거리순 장소, 빈 값 정리', () => {
    const doc = (id: string, distance: string, extra = {}) => ({
      id, place_name: `곳${id}`, distance, road_address_name: '', address_name: `주소${id}`, phone: '', place_url: `http://place.map.kakao.com/${id}`, x: '127.0', y: '37.5', ...extra,
    })
    const places = toPlaces([doc('1', '780'), doc('2', '200', { road_address_name: '도로명2', phone: '02-0000-0101' })])
    expect(places.map((p) => p.id)).toEqual(['2', '1'])
    expect(places[0]).toEqual({ id: '2', name: '곳2', distance: '200 m', address: '도로명2', phone: '02-0000-0101', url: 'https://place.map.kakao.com/2', lat: 37.5, lng: 127 })
    expect(places[1]).toMatchObject({ address: '주소1', phone: null })
  })
})
