import { beforeEach, describe, expect, it } from 'vitest'
import { deleteAccount } from '@/server/account/delete'
import { createTestDb } from '@/server/db/test-db'
import { addBookmark, listBookmarks, removeBookmark } from '../bookmarks'

let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
  await t.client.exec(`insert into users (id) values ('a'), ('b')`)
})

const place = (category: string, placeId: string) => ({ category, placeId, name: `곳 ${placeId}`, address: '서울 중구', phone: null, url: 'https://place.map.kakao.com/' + placeId, lat: 37.5, lng: 127 })

describe('지도 북마크 저장', () => {
  it('종류별로 따로 저장하고, 같은 곳을 두 번 넣어도 하나, 종류 순서로 돌려준다', async () => {
    expect(await addBookmark(t.db, 'a', place('parking', '1'))).toBe(true)
    expect(await addBookmark(t.db, 'a', place('gas', '1'))).toBe(true)
    expect(await addBookmark(t.db, 'a', place('gas', '1'))).toBe(true)
    expect(await addBookmark(t.db, 'a', place('repair', '2'))).toBe(true)
    expect((await listBookmarks(t.db, 'a')).map((b) => `${b.category}:${b.placeId}`)).toEqual(['repair:2', 'gas:1', 'parking:1'])
  })

  it('잘못된 값은 저장하지 않는다', async () => {
    expect(await addBookmark(t.db, 'a', { ...place('gas', '1'), url: 'javascript:1' })).toBe(false)
    expect(await listBookmarks(t.db, 'a')).toEqual([])
  })

  it('본인 것만 보이고 지워진다, 탈퇴하면 함께 지워진다', async () => {
    await addBookmark(t.db, 'a', place('gas', '1'))
    await addBookmark(t.db, 'b', place('gas', '1'))
    expect(await listBookmarks(t.db, 'b')).toHaveLength(1)
    await removeBookmark(t.db, 'b', 'gas', '1')
    expect(await listBookmarks(t.db, 'b')).toEqual([])
    expect(await listBookmarks(t.db, 'a')).toHaveLength(1)
    await deleteAccount(t.db, 'a')
    expect(await listBookmarks(t.db, 'a')).toEqual([])
  })
})
