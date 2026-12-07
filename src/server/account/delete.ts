// 회원 탈퇴 (설계 12장: 탈퇴 시 전부 삭제). users 행을 지우면 외래키 CASCADE 로
// 로그인 연결 · 세션 · 차량(→ 정비 · 실측 기록, 계절 체크, 보정 기록) · 알림 · 구독 · 알림 설정 · 지도 북마크가 함께 지워진다
import { eq } from 'drizzle-orm'
import type { Db } from '@/server/db/client'
import { users } from '@/server/db/schema'

export async function deleteAccount(db: Db, userId: string): Promise<void> {
  await db.delete(users).where(eq(users.id, userId))
}
