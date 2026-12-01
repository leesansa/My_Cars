import { beforeEach, describe, expect, it } from 'vitest'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { createVehicleFromOnboarding } from '@/server/vehicles/onboarding'
import { setSeasonalCheck } from '../mutations'

const WINTER = '2026-11-26'
const car = (fuelType: string, vehicleModelId: string, modelYear: number) => ({
  vehicleModelId, customModelName: null, modelYear, fuelType, nickname: null,
  odometerKm: 42000, odometerDate: '2026-11-01', dailyKm: 31, records: [],
})

let t: Awaited<ReturnType<typeof createTestDb>>
const count = async () => (await t.client.query<{ n: number }>('select count(*)::int n from seasonal_checks')).rows[0].n

beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
  await t.client.exec(`insert into users (id) values ('gas'), ('ev'), ('none')`)
  await createVehicleFromOnboarding(t.db, 'gas', car('GASOLINE', 'hyundai-avante-cn7', 2021), WINTER)
  await createVehicleFromOnboarding(t.db, 'ev', car('EV', 'hyundai-ioniq5', 2022), WINTER)
})

describe('setSeasonalCheck', () => {
  it('겨울 가솔린 차: 부동액 농도 체크 · 해제, 두 번 체크해도 1행', async () => {
    expect(await setSeasonalCheck(t.db, 'gas', 'WINTER_ANTIFREEZE', true, WINTER)).toEqual({ ok: true })
    expect(await setSeasonalCheck(t.db, 'gas', 'WINTER_ANTIFREEZE', true, WINTER)).toEqual({ ok: true })
    expect(await count()).toBe(1)
    const { rows } = await t.client.query<{ season_key: string }>('select season_key from seasonal_checks')
    expect(rows[0].season_key).toBe('2026-WINTER')
    expect(await setSeasonalCheck(t.db, 'gas', 'WINTER_ANTIFREEZE', false, WINTER)).toEqual({ ok: true })
    expect(await count()).toBe(0)
  })

  it('전기차의 부동액 · 다른 계절 항목 · 없는 항목 · 차 없는 사용자 → NOT_FOUND', async () => {
    for (const [user, id] of [['ev', 'WINTER_ANTIFREEZE'], ['gas', 'SPRING_AC_FILTER'], ['gas', 'NOPE'], ['none', 'WINTER_BATTERY']]) {
      expect(await setSeasonalCheck(t.db, user, id, true, WINTER)).toEqual({ ok: false, reason: 'NOT_FOUND' })
    }
    expect(await count()).toBe(0)
  })
})
