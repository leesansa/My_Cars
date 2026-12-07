import { describe, expect, it } from 'vitest'
import { bookmarksNear, parseBookmark, type Bookmark } from '../bookmarks'

const ok = { category: 'gas', placeId: 'A0001', name: ' 행복주유소 ', address: '서울 중구 1', phone: '', url: 'https://place.map.kakao.com/1', lat: 37.56, lng: 126.97 }

describe('지도 북마크', () => {
  it('정상 값은 다듬어서 받는다 (빈 전화번호는 null)', () => {
    expect(parseBookmark(ok)).toEqual({ ...ok, name: '행복주유소', phone: null })
  })

  it('북마크할 수 없는 종류 · 잘못된 링크 · 국외 좌표 · 빈 이름은 거절', () => {
    expect(parseBookmark({ ...ok, category: 'tire' })).toBeNull()
    expect(parseBookmark({ ...ok, url: 'javascript:alert(1)' })).toBeNull()
    expect(parseBookmark({ ...ok, lat: 0 })).toBeNull()
    expect(parseBookmark({ ...ok, lat: '37.5' })).toBeNull()
    expect(parseBookmark({ ...ok, name: '  ' })).toBeNull()
    expect(parseBookmark(null)).toBeNull()
  })

  it('그 종류의 북마크만 기준점에서 가까운 순으로', () => {
    const b = (id: string, category: Bookmark['category'], lat: number): Bookmark => ({ ...ok, id, placeId: id, category, phone: null, lat } as Bookmark)
    const near = bookmarksNear([b('far', 'gas', 37.6), b('wash', 'wash', 37.5), b('near', 'gas', 37.5)], 'gas', 37.5, 126.97)
    expect(near.map((p) => [p.id, p.distance])).toEqual([['near', '0 m'], ['far', '11.1 km']])
  })
})
