import { beforeEach, describe, expect, it } from 'vitest'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { createVehicleFromOnboarding } from '@/server/vehicles/onboarding'
import { getMapContext } from '../queries'

let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
  await t.client.exec(`insert into users (id) values ('a')`)
  await createVehicleFromOnboarding(t.db, 'a', {
    vehicleModelId: null, customModelName: '포니', modelYear: 2021, fuelType: 'EV', nickname: null,
    odometerKm: 1000, odometerDate: '2026-11-01', dailyKm: 30, records: [],
  }, '2026-11-26')
})

describe('getMapContext', () => {
  it('로그인 · 항목 있음', async () => {
    expect(await getMapContext(t.db, 'a', 'TIRE_REPLACE')).toEqual({ fuel: 'EV', item: { name: expect.any(String), mapKeyword: '타이어' } })
  })

  it('로그인 안 함 · 모르는 항목', async () => {
    expect(await getMapContext(t.db, null, 'NOPE')).toEqual({ fuel: null, item: null })
  })
})
