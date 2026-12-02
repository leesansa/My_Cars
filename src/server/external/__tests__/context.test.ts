import { beforeEach, describe, expect, it } from 'vitest'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { createVehicleFromOnboarding } from '@/server/vehicles/onboarding'
import { getSearchContext } from '../context'

let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
  await t.client.exec(`insert into users (id) values ('a'), ('b')`)
  const base = { modelYear: 2021, fuelType: 'GASOLINE', nickname: null, odometerKm: 1000, odometerDate: '2026-11-01', dailyKm: 30, records: [] }
  await createVehicleFromOnboarding(t.db, 'a', { ...base, vehicleModelId: 'hyundai-avante-cn7', customModelName: null }, '2026-11-26')
  await createVehicleFromOnboarding(t.db, 'b', { ...base, vehicleModelId: null, customModelName: '포니' }, '2026-11-26')
})

describe('getSearchContext', () => {
  it('목록 차종: 연료 · 이름 · 세대, 항목 지도 · 쇼핑 키워드', async () => {
    expect(await getSearchContext(t.db, 'a', 'ENGINE_OIL')).toEqual({
      fuel: 'GASOLINE', modelName: '아반떼', modelLabel: '아반떼 CN7',
      item: { name: '엔진오일·오일필터', mapKeyword: '정비소', shopKeyword: '엔진오일' },
    })
  })

  it('기타 차종 · 로그인 안 함', async () => {
    expect(await getSearchContext(t.db, 'b')).toMatchObject({ modelName: '포니', modelLabel: '포니', item: null })
    expect(await getSearchContext(t.db, null, 'NOPE')).toEqual({ fuel: null, modelName: null, modelLabel: null, item: null })
  })
})
