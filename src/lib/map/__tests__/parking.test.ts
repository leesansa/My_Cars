import { describe, expect, it } from 'vitest'
import { addressKey, isMechanical, mechanicalKinds, mechanicalLabel, mechIndex } from '../parking'

describe('기계식 주차장', () => {
  it('주소 키: 시도 표기 · 괄호 · 지하가 달라도 같은 키', () => {
    expect(addressKey('서울특별시 강남구 강남대로 432 (역삼동)')).toBe('강남구 강남대로 432')
    expect(addressKey('서울 강남구 강남대로 432')).toBe('강남구 강남대로 432')
    expect(addressKey('서울 영등포구 여의동로 지하 343')).toBe('영등포구 여의동로 343')
    expect(addressKey('서울 강남구')).toBe('')
    expect(addressKey('')).toBe('')
  })

  const index = mechIndex({ kinds: ['승강기식', '2단식'], rows: [['강남구 강남대로 432', '0'], ['서초구 서초동 1320-10', '0,1']] })

  it('도로명 먼저, 없으면 지번으로 찾고 노상 주차장은 뺀다', () => {
    expect(mechanicalKinds(index, { name: '점프밀라노 주차장', road: '서울 강남구 강남대로 432', jibun: '' })).toEqual(['승강기식'])
    expect(mechanicalKinds(index, { name: '빌딩 주차장', road: '', jibun: '서울 서초구 서초동 1320-10' })).toEqual(['승강기식', '2단식'])
    expect(mechanicalKinds(index, { name: '역 앞 노상공영주차장', road: '서울 강남구 강남대로 432', jibun: '' })).toBeNull()
    expect(mechanicalKinds(index, { name: '공영주차장', road: '서울 강남구 테헤란로 1', jibun: '서울 강남구 역삼동 1' })).toBeNull()
  })

  it('표시 문구 · 판별', () => {
    expect(mechanicalLabel(['승강기식', '2단식'])).toBe('기계식 포함 · 승강기식, 2단식')
    const base = { id: '1', name: '가', distance: '1 m', address: '', phone: null, url: '', lat: 0, lng: 0 }
    expect(isMechanical({ ...base, mechanical: ['승강기식'] } as never)).toBe(true)
    expect(isMechanical({ ...base, mechanical: null } as never)).toBe(false)
    expect(isMechanical(base)).toBe(false)
  })
})
