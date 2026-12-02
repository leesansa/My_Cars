import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import { sessions, users, vehicles } from '@/server/db/schema'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { deleteDemoSession, sessionCookieName, startDemoSession } from '../session'
import { DEMO_USER_ID, isDemoUser } from '../user'

let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
})

describe('데모 세션', () => {
  it('데모 데이터가 없으면 만들고, 데모 사용자 세션을 2시간짜리로', async () => {
    const now = new Date('2026-12-02T03:00:00Z')
    const s = await startDemoSession(t.db, now)
    const [row] = await t.db.select().from(sessions).where(eq(sessions.sessionToken, s.token))
    expect(row.userId).toBe(DEMO_USER_ID)
    expect(row.expires.getTime() - now.getTime()).toBe(2 * 3600_000)
    expect(await t.db.select().from(vehicles).where(eq(vehicles.userId, DEMO_USER_ID))).toHaveLength(1)
  })

  it('만료된 데모 세션은 다음 진입 때 지운다', async () => {
    await startDemoSession(t.db, new Date('2026-12-01T00:00:00Z'))
    await startDemoSession(t.db, new Date('2026-12-02T00:00:00Z'))
    expect(await t.db.select().from(sessions)).toHaveLength(1)
  })

  it('로그인 전 정리: 데모 세션만 지우고 실제 사용자 세션은 남긴다', async () => {
    const demo = await startDemoSession(t.db, new Date())
    await t.db.insert(users).values({ id: 'real' })
    await t.db.insert(sessions).values({ sessionToken: 'real-token', userId: 'real', expires: new Date(Date.now() + 3600_000) })
    await deleteDemoSession(t.db, demo.token)
    await deleteDemoSession(t.db, 'real-token')
    expect((await t.db.select().from(sessions)).map((s) => s.sessionToken)).toEqual(['real-token'])
  })

  it('쿠키 이름 · 데모 판별', () => {
    expect(sessionCookieName(true)).toBe('__Secure-authjs.session-token')
    expect(sessionCookieName(false)).toBe('authjs.session-token')
    expect(isDemoUser(DEMO_USER_ID)).toBe(true)
    expect(isDemoUser('someone')).toBe(false)
  })
})
