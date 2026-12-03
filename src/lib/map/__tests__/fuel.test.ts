import { describe, expect, it } from 'vitest'
import { coverCenters, formatPrice, fromKatec, isOpinetProduct, isRadius, mergeAround, productFor, sortStations, toKatec, toStations } from '../fuel'

describe('오피넷 제품 코드', () => {
  it('연료 → 코드 (하이브리드 · 차 없음은 휘발유, 전기차는 없음)', () => {
    expect(productFor('GASOLINE')).toBe('B027')
    expect(productFor('HYBRID')).toBe('B027')
    expect(productFor(null)).toBe('B027')
    expect(productFor('DIESEL')).toBe('D047')
    expect(productFor('LPG')).toBe('K015')
    expect(productFor('EV')).toBeNull()
  })

  it('요청 값 검사', () => {
    expect(isOpinetProduct('D047')).toBe(true)
    expect(isOpinetProduct('C004')).toBe(false) // 실내등유는 받지 않는다
    expect(isOpinetProduct(null)).toBe(false)
  })
})

describe('KATEC 좌표', () => {
  it('강남 GS타워 근처: 위경도 ↔ KATEC 이 오피넷 예시 좌표와 맞고 되돌리면 같은 자리', () => {
    const { x, y } = toKatec(37.5027, 127.0364)
    expect(Math.abs(x - 314996)).toBeLessThan(50)
    expect(Math.abs(y - 544938)).toBeLessThan(50)
    const back = fromKatec(x, y)
    expect(back.lat).toBeCloseTo(37.5027, 6)
    expect(back.lng).toBeCloseTo(127.0364, 6)
  })
})

describe('주유소 정리 · 정렬', () => {
  const oil = (id: string, price: number | string, distance: number | string, extra = {}) => ({
    UNI_ID: id, POLL_DIV_CD: 'GSC', OS_NM: `주유소${id}`, PRICE: price, DISTANCE: distance, GIS_X_COOR: '314996.159', GIS_Y_COOR: '544938.50758', ...extra,
  })

  it('응답 → 가격 · 거리 · 상표 · 카카오맵 링크, 가격 0 은 뺀다', () => {
    const [s, ...rest] = toStations([oil('A', '1725', '885.4'), oil('B', 0, 100), oil('C', 1700, 50, { POLL_DIV_CD: undefined, POLL_DIV_CO: 'XYZ' })])
    expect(rest).toHaveLength(1)
    expect(rest[0].brand).toBeNull()
    expect(s).toMatchObject({ id: 'A', name: '주유소A', price: 1725, meters: 885.4, distance: '885 m', brand: 'GS칼텍스', address: '', phone: null })
    expect(s.url).toMatch(/^https:\/\/map\.kakao\.com\/link\/map\/%EC%A3%BC/)
    expect(s.lat).toBeCloseTo(37.5027, 3)
  })

  it('가격순(같으면 가까운 곳) · 거리순', () => {
    const list = toStations([oil('A', 1800, 300), oil('B', 1700, 900), oil('C', 1700, 200)])
    expect(sortStations(list, 'price').map((s) => s.id)).toEqual(['C', 'B', 'A'])
    expect(sortStations(list, 'distance').map((s) => s.id)).toEqual(['C', 'A', 'B'])
  })

  it('가격 표시', () => {
    expect(formatPrice(1725)).toBe('1,725원')
  })
})

describe('10km 반경 (오피넷은 한 번에 5km)', () => {
  it('5km 는 한 번, 10km 는 중심 + 둘레 6곳이고 10km 원 안 모든 점이 어느 5km 원 안에 든다', () => {
    expect(coverCenters(0, 0, 5000)).toEqual([{ x: 0, y: 0 }])
    const cs = coverCenters(0, 0, 10000)
    expect(cs).toHaveLength(7)
    for (let r = 0; r <= 10000; r += 500) {
      for (let a = 0; a < 360; a += 5) {
        const px = r * Math.cos(a * Math.PI / 180), py = r * Math.sin(a * Math.PI / 180)
        expect(cs.some((c) => Math.hypot(px - c.x, py - c.y) <= 5000 + 1e-6)).toBe(true)
      }
    }
  })

  it('합치기: 같은 주유소 한 번, 실제 중심에서 거리 다시 재고 반경 밖은 뺀다', () => {
    const o = (id: string, x: number, y: number) => ({ UNI_ID: id, OS_NM: id, PRICE: 1700, DISTANCE: 1, GIS_X_COOR: x, GIS_Y_COOR: y })
    const merged = mergeAround([o('A', 3000, 4000), o('A', 3000, 4000), o('B', 9000, 0), o('C', 11000, 0)], 0, 0, 10000)
    expect(merged.map((m) => [m.UNI_ID, m.DISTANCE])).toEqual([['A', 5000], ['B', 9000]])
  })

  it('반경 값 검사', () => {
    expect(isRadius(5)).toBe(true)
    expect(isRadius(10)).toBe(true)
    expect(isRadius(7)).toBe(false)
  })
})
