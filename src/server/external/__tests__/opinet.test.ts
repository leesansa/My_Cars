import { afterEach, describe, expect, it, vi } from 'vitest'
import { HttpError } from '@/server/http'
import { nearbyStations } from '../opinet'

afterEach(() => vi.unstubAllGlobals())

describe('오피넷 반경 내 주유소', () => {
  it('키가 없으면 503 (호출하지 않음)', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    await expect(nearbyStations(37.5, 127.03, 'B027', '')).rejects.toMatchObject({ status: 503 })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('KATEC 좌표 · 가격순 · 제품 코드로 부르고 주유소로 정리', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ RESULT: { OIL: [{ UNI_ID: 'A', POLL_DIV_CD: 'SOL', OS_NM: '가', PRICE: 1700, DISTANCE: 300, GIS_X_COOR: 314996, GIS_Y_COOR: 544938 }] } }))
    vi.stubGlobal('fetch', fetch)
    const list = await nearbyStations(37.5027, 127.0364, 'D047', 'k')
    const url = new URL(fetch.mock.calls[0][0])
    expect(url.searchParams.get('prodcd')).toBe('D047')
    expect(url.searchParams.get('sort')).toBe('1')
    expect(Math.abs(Number(url.searchParams.get('x')) - 314996)).toBeLessThan(50)
    expect(list).toMatchObject([{ id: 'A', price: 1700, brand: 'S-OIL' }])
  })

  it('응답 실패 · 형식 오류는 502', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('x', { status: 500 })))
    await expect(nearbyStations(37.5, 127.03, 'B027', 'k')).rejects.toBeInstanceOf(HttpError)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: 'bad key' })))
    await expect(nearbyStations(37.5, 127.03, 'B027', 'k')).rejects.toMatchObject({ status: 502 })
  })
})
