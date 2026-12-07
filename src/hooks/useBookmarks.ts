'use client'
// 지도 북마크 화면 상태: 누르면 바로 별을 바꾸고(낙관적), 저장에 실패하면 되돌리고 토스트로 알린다
import { useState } from 'react'
import { showToast } from '@/components/common/Toast'
import type { Bookmark, BookmarkCategory } from '@/lib/map/bookmarks'
import type { Place } from '@/lib/map/places'
import type { ActionResult } from '@/types'

export const LOGIN_FOR_BOOKMARK = '로그인하면 장소를 북마크할 수 있어요.'

export function useBookmarks(initial: Bookmark[], loggedIn: boolean, save: (place: Omit<Bookmark, 'id'>, on: boolean) => Promise<ActionResult>) {
  const [list, setList] = useState(initial)
  const isOn = (category: BookmarkCategory, placeId: string) => list.some((b) => b.category === category && b.placeId === placeId)

  const toggle = async (category: BookmarkCategory, p: Place) => {
    if (!loggedIn) return showToast(LOGIN_FOR_BOOKMARK)
    const on = !isOn(category, p.id)
    const input = { category, placeId: p.id, name: p.name, address: p.address, phone: p.phone, url: p.url, lat: p.lat, lng: p.lng }
    const before = list
    setList(on ? [...list, { ...input, id: `new-${p.id}` }] : list.filter((b) => !(b.category === category && b.placeId === p.id)))
    const r = await save(input, on).catch(() => ({ fieldErrors: { _: '북마크를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.' } }))
    if (r.fieldErrors) {
      setList(before)
      showToast(Object.values(r.fieldErrors)[0])
    } else showToast(on ? `${p.name}을(를) 북마크했어요.` : '북마크를 해제했어요.')
  }

  return { list, isOn, toggle }
}
