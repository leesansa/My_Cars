import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { notificationPrefs, notifications } from '@/server/db/schema'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { createVehicleFromOnboarding } from '@/server/vehicles/onboarding'
import { runDailyNotifications } from '../daily'

const NOW = new Date('2026-11-26T00:05:00Z') // KST 11/26 09:05
const onboarding = {
  vehicleModelId: 'hyundai-avante-cn7', customModelName: null, modelYear: 2021, fuelType: 'GASOLINE', nickname: '내 아반떼',
  odometerKm: 42000, odometerDate: '2026-11-01', dailyKm: 31,
  records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 33300 }],
}

let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
  await t.client.exec(`insert into users (id, is_demo) values ('a', false), ('demo', true)`)
  await createVehicleFromOnboarding(t.db, 'a', onboarding, '2026-11-26')
  await createVehicleFromOnboarding(t.db, 'demo', onboarding, '2026-11-26')
})

describe('runDailyNotifications', () => {
  it('알림함에 저장하고 새 알림을 한 번의 푸시로 묶는다', async () => {
    const push = vi.fn(async () => ({ sent: 1 }))
    const r = await runDailyNotifications(t.db, NOW, push)
    const rows = await t.db.select().from(notifications).where(eq(notifications.userId, 'a'))
    expect(rows.find((n) => n.itemCode === 'ENGINE_OIL')).toMatchObject({
      type: 'DUE_SOON', title: '엔진오일·오일필터 교체 시기가 다가와요', body: '12/1 교체 예정이에요.', url: '/maintenance/ENGINE_OIL', readAt: null,
    })
    expect(rows.find((n) => n.type === 'SEASONAL')).toMatchObject({ title: '겨울철 차량 점검 시즌이에요', url: '/dashboard' })
    expect(r).toEqual({ users: 1, created: rows.length, pushed: 1 })
    expect(push).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith('a', expect.objectContaining({ title: `정비 알림 ${rows.length}건` }))
  })

  it('같은 날 두 번 돌아도 알림이 늘지 않고 푸시도 다시 보내지 않는다', async () => {
    const push = vi.fn(async () => ({}))
    await runDailyNotifications(t.db, NOW, push)
    const again = await runDailyNotifications(t.db, NOW, push)
    expect(again.created).toBe(0)
    expect(push).toHaveBeenCalledTimes(1)
  })

  it('데모 사용자 · 전체 끄기는 건너뛴다', async () => {
    await t.db.insert(notificationPrefs).values({ userId: 'a', allOff: true })
    const r = await runDailyNotifications(t.db, NOW, vi.fn())
    expect(r.created).toBe(0)
    expect(await t.db.select().from(notifications)).toEqual([])
  })

  it('종류를 끄면 그 종류만 빠진다', async () => {
    await t.db.insert(notificationPrefs).values({ userId: 'a', seasonal: false })
    await runDailyNotifications(t.db, NOW, vi.fn(async () => ({})))
    const types = (await t.db.select().from(notifications)).map((n) => n.type)
    expect(types).not.toContain('SEASONAL')
    expect(types).toContain('DUE_SOON')
  })

  it('푸시가 실패해도 알림함에는 남는다', async () => {
    const r = await runDailyNotifications(t.db, NOW, vi.fn(async () => { throw new Error('down') }))
    expect(r.created).toBeGreaterThan(0)
    expect(r.pushed).toBe(0)
  })
})
