import { beforeEach, describe, expect, it } from 'vitest'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { createVehicleFromOnboarding } from '@/server/vehicles/onboarding'
import { addMaintenanceRecord } from '../mutations'
import { getTimeline } from '../queries'

const TODAY = '2026-11-30'
const onboarding = {
  vehicleModelId: 'hyundai-avante-cn7', customModelName: null, modelYear: 2021, fuelType: 'GASOLINE', nickname: '내 아반떼',
  odometerKm: 42000, odometerDate: '2026-11-01', dailyKm: 31,
  records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 33300 }],
}

let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
  await t.client.exec(`insert into users (id) values ('a'), ('b')`)
  await createVehicleFromOnboarding(t.db, 'a', onboarding, TODAY)
  await addMaintenanceRecord(t.db, 'a', 'ENGINE_OIL', { date: '2026-11-27', km: 43100, cost: 65000, memo: null }, TODAY)
  await addMaintenanceRecord(t.db, 'a', 'AC_FILTER', { date: '2026-10-20', km: 41450, cost: 22000, memo: null }, TODAY)
})

describe('getTimeline (Figma 13:90)', () => {
  it('차량 · 최근 실측 · 월별 기록 4개', async () => {
    const tl = await getTimeline(t.db, 'a', 'all')
    expect(tl).toMatchObject({ vehicleTitle: '내 아반떼', vehicleSubtitle: 'CN7 · 2021 · 가솔린', count: 4, latestReading: { km: '43,100 km', note: '11/27 · 정비 기록에서 반영' } })
    expect(tl?.groups.map((g) => g.entries.map((e) => e.badge))).toEqual([
      ['계기판 실측 연동', '직접 입력'], ['과거 정비 기록'], ['차량 등록 시 입력한 월 단위 기록'],
    ])
  })

  it('필터: 정비 3 · 계기판 실측 2', async () => {
    expect((await getTimeline(t.db, 'a', 'maintenance'))?.count).toBe(3)
    expect((await getTimeline(t.db, 'a', 'odometer'))?.count).toBe(2)
  })

  it('차 없는 사용자 → null', async () => {
    expect(await getTimeline(t.db, 'b', 'all')).toBeNull()
  })
})
