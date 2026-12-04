import { describe, expect, it } from 'vitest'
import { POST } from '../route'

const post = (body: unknown) => POST(new Request('http://x/api/parking/mechanical', { method: 'POST', body: JSON.stringify(body) }))

describe('POST /api/parking/mechanical', () => {
  it('목록에 있는 주차장만 종류와 함께 돌려준다', async () => {
    const res = await post({ places: [{ id: 'a', name: '점프밀라노 주차장', road: '서울 강남구 강남대로 432', jibun: '' }, { id: 'b', name: '공원', road: '', jibun: '서울 강남구 역삼동 1' }] })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ mechanical: { a: ['수평순환식'] } })
  })

  it('형식이 틀리거나 너무 많으면 400', async () => {
    expect((await post(null)).status).toBe(400)
    expect((await post({ places: [{ id: 1 }] })).status).toBe(400)
    expect((await post({ places: Array.from({ length: 46 }, (_, i) => ({ id: String(i), name: '', road: '', jibun: '' })) })).status).toBe(400)
  })
})
