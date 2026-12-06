import { beforeEach, describe, expect, it } from 'vitest'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { addMaintenanceRecord } from '@/server/records/mutations'
import { createVehicleFromOnboarding } from '@/server/vehicles/onboarding'
import { getItemDetail } from '../queries'

const TODAY = '2026-11-26'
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
})

describe('getItemDetail', () => {
  it('엔진오일 상세 (Figma 10:90)', async () => {
    const d = await getItemDetail(t.db, 'a', 'ENGINE_OIL', TODAY)
    expect(d).toMatchObject({
      itemCode: 'ENGINE_OIL', name: '엔진오일·오일필터', vehicleLabel: '내 아반떼 · CN7 · 2021 · 가솔린',
      nextDueLabel: '12월 1일', remainingKm: '약 525 km', byPeriod: '12/1', byDistance: '12/13',
      latestReading: { date: '2026-11-01', km: 42000 },
    })
    expect(d?.description.length).toBeGreaterThan(0)
    expect(d?.records).toEqual([
      { id: expect.any(String), date: '2025/12', km: '33,300 km', cost: '—', memo: '—', value: { date: '2025-12-01', km: 33300, cost: null, memo: null, oilProduct: null, oilViscosity: null, filterProduct: null } },
    ])
  })

  it('기록은 최신순, 비용 · 메모 표시', async () => {
    await addMaintenanceRecord(t.db, 'a', 'ENGINE_OIL', { date: '2026-11-20', km: 42600, cost: 65000, memo: '교체' }, TODAY)
    const d = await getItemDetail(t.db, 'a', 'ENGINE_OIL', TODAY)
    expect(d?.records.map((r) => [r.date, r.cost, r.memo])).toEqual([['2026/11/20', '65,000원', '교체'], ['2025/12', '—', '—']])
  })

  it('연료에 없는 항목 · 없는 항목 · 차 없는 사용자 → null', async () => {
    expect(await getItemDetail(t.db, 'a', 'REDUCER_OIL', TODAY)).toBeNull()
    expect(await getItemDetail(t.db, 'a', 'NOPE', TODAY)).toBeNull()
    expect(await getItemDetail(t.db, 'b', 'ENGINE_OIL', TODAY)).toBeNull()
  })
})
