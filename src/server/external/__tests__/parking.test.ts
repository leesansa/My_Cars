import { describe, expect, it } from 'vitest'
import { mechanicalByPlace } from '../parking'

describe('기계식주차장 데이터', () => {
  it('실제 목록에서 찾는다 (스크립트와 addressKey 규칙이 같은지 확인)', () => {
    const out = mechanicalByPlace([
      { id: 'a', name: '점프밀라노 주차장', road: '서울 강남구 강남대로 432', jibun: '서울 강남구 역삼동 815' },
      { id: 'b', name: '시그마타워 주차장', road: '', jibun: '서울 송파구 신천동 7-19' },
      { id: 'c', name: '여의도공원 공영주차장', road: '', jibun: '서울 영등포구 여의도동 2-11' },
    ])
    expect(out).toEqual({ a: ['수평순환식'], b: ['평면왕복식'] })
  })
})
