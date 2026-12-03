import { describe, expect, it } from 'vitest'
import { formatPrice, fromKatec, isOpinetProduct, productFor, sortStations, toKatec, toStations } from '../fuel'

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
