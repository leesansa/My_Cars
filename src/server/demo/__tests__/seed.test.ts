import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it } from 'vitest'
import { notifications, odometerReadings, users } from '@/server/db/schema'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { getDashboard } from '@/server/dashboard/queries'
import { DEMO_USER_ID, ensureDemo, resetDemo } from '../seed'

let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
})

describe('데모 데이터', () => {
  for (const today of ['2026-03-15', '2026-11-26', '2027-08-02']) {
    it(`언제 열어도 교체 필요 1 · 곧 교체 2 · 보정 제안 (${today})`, async () => {
      await resetDemo(t.db, today)
      const d = await getDashboard(t.db, DEMO_USER_ID, today)
      const by = (s: string) => d!.items.filter((i) => i.status === s).map((i) => i.itemCode).sort()
      expect(by('OVERDUE')).toEqual(['BRAKE_FLUID'])
      expect(by('DUE_SOON')).toEqual(['AC_FILTER', 'ENGINE_OIL'])
      expect(d!.calibration).toEqual({ currentDailyKm: 35, suggestedDailyKm: 45 })
      expect(d!.vehicle.title).toBe('데모 K5')
      expect(d!.seasonal.items.filter((i) => i.checked)).toHaveLength(1)
    })
  }

  it('여러 번 돌려도 같고(멱등), 사용자는 데모 표시', async () => {
    await resetDemo(t.db, '2026-11-26')
    await resetDemo(t.db, '2026-11-27')
    await ensureDemo(t.db, '2026-11-28') // 이미 있으면 건드리지 않는다
    expect(await t.db.select().from(notifications).where(eq(notifications.userId, DEMO_USER_ID))).toHaveLength(3)
    expect(await t.db.select().from(odometerReadings)).toHaveLength(4)
    expect((await t.db.select().from(users).where(eq(users.id, DEMO_USER_ID)))[0].isDemo).toBe(true)
  })
})
