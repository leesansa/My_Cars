// 지도 북마크 저장 · 조회 · 삭제. 모두 userId 로 범위를 좁힌다
import { and, asc, eq } from 'drizzle-orm'
import { BOOKMARK_CATEGORIES, type Bookmark, type BookmarkInput, isBookmarkCategory, parseBookmark } from '@/lib/map/bookmarks'
import type { Db } from '@/server/db/client'
import { placeBookmarks } from '@/server/db/schema'

/** 내 북마크 전부: 종류 순서(정비소 · 주유소 · 세차장 · 주차장) → 저장한 순서 */
export async function listBookmarks(db: Db, userId: string): Promise<Bookmark[]> {
  const rows = await db.select().from(placeBookmarks).where(eq(placeBookmarks.userId, userId)).orderBy(asc(placeBookmarks.createdAt))
  return rows
    .filter((r) => isBookmarkCategory(r.category))
    .sort((a, b) => BOOKMARK_CATEGORIES.indexOf(a.category as never) - BOOKMARK_CATEGORIES.indexOf(b.category as never))
    .map((r) => ({ id: r.id, category: r.category as BookmarkInput['category'], placeId: r.placeId, name: r.name, address: r.address, phone: r.phone, url: r.url, lat: r.lat, lng: r.lng }))
}

/** 추가. 값은 화면에서 오므로 다시 검사하고, 이미 있으면 그대로 둔다 */
export async function addBookmark(db: Db, userId: string, input: unknown): Promise<boolean> {
  const b = parseBookmark(input)
  if (!b) return false
  await db.insert(placeBookmarks).values({ ...b, userId }).onConflictDoNothing()
  return true
}

export async function removeBookmark(db: Db, userId: string, category: string, placeId: string): Promise<void> {
  await db.delete(placeBookmarks).where(and(eq(placeBookmarks.userId, userId), eq(placeBookmarks.category, category), eq(placeBookmarks.placeId, placeId)))
}
