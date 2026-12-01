import { beforeEach, describe, expect, it } from 'vitest'
import { getDashboard } from '../queries'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { setSeasonalCheck } from '@/server/seasonal/mutations'
import { addOdometerReading, dismissCalibration } from '@/server/vehicles/mutations'
import { createVehicleFromOnboarding } from '@/server/vehicles/onboarding'

const TODAY = '2026-11-26'
const onboarding = {
  vehicleModelId: 'hyundai-avante-cn7', customModelName: null, modelYear: 2021, fuelType: 'GASOLINE', nickname: '내 아반떼',
  odometerKm: 42000, odometerDate: '2026-11-01', dailyKm: 31,
  records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 33300 }],
}
const SEVERITY = { OVERDUE: 0, DUE_SOON: 1, OK: 2, UNKNOWN: 3 } as const

let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
  await t.client.exec(`insert into users (id) values ('a'), ('b'), ('none')`)
  await createVehicleFromOnboarding(t.db, 'a', onboarding, TODAY)
})

describe('getDashboard', () => {
  it('차량 요약: 설계 7.5 의 추정 주행거리 42,775km', async () => {
    const d = await getDashboard(t.db, 'a', TODAY)
    expect(d?.today).toBe(TODAY)
    expect(d?.vehicle).toEqual({ title: '내 아반떼', subtitle: 'CN7 · 2021 · 가솔린', estimatedKm: 42775, lastReadingDate: '2026-11-01', dailyKm: 31, monthlyKm: 942 })
  })

  it('먼저 확인할 정비에 엔진오일(곧 교체)', async () => {
    const d = await getDashboard(t.db, 'a', TODAY)
    expect(d?.attention.find((x) => x.itemCode === 'ENGINE_OIL')).toMatchObject({ status: 'DUE_SOON', name: '엔진오일·오일필터', attentionSummary: '약 525km 남음 · 12/1 예상' })
    expect(d?.attention.every((x) => x.status === 'OVERDUE' || x.status === 'DUE_SOON')).toBe(true)
  })

  it('전체 목록: 가솔린 규칙 12개, 상태 → 항목 순서로 정렬', async () => {
    const d = (await getDashboard(t.db, 'a', TODAY))!
    expect(d.items).toHaveLength(12)
    const keys = d.items.map((x) => SEVERITY[x.status])
    expect(keys).toEqual([...keys].sort((p, q) => p - q))
    // 같은 상태 안에서는 항목 순서(sortOrder): 양호 중 에어컨 필터(2)가 타이어 위치 교환(4)보다 앞
    const ok = d.items.filter((x) => x.status === 'OK').map((x) => x.itemCode)
    expect(ok.indexOf('AC_FILTER')).toBeLessThan(ok.indexOf('TIRE_ROTATION'))
    expect(d.items.filter((x) => x.status === 'UNKNOWN').map((x) => x.itemCode)).toEqual(['BATTERY_12V', 'WIPER'])
  })

  it('"기타" 차종은 직접 입력한 이름, 부제에 세대 없음', async () => {
    await createVehicleFromOnboarding(t.db, 'b', { ...onboarding, vehicleModelId: null, customModelName: '포니', nickname: null, records: [] }, TODAY)
    expect((await getDashboard(t.db, 'b', TODAY))?.vehicle).toMatchObject({ title: '포니', subtitle: '2021 · 가솔린' })
  })

  it('다른 사용자의 차 · 기록이 섞이지 않는다', async () => {
    await createVehicleFromOnboarding(t.db, 'b', { ...onboarding, nickname: 'B 차', odometerKm: 90000, records: [{ itemCode: 'ENGINE_OIL', month: '2024-01', km: 10000 }] }, TODAY)
    const a = await getDashboard(t.db, 'a', TODAY)
    expect(a?.vehicle.title).toBe('내 아반떼')
    expect(a?.vehicle.estimatedKm).toBe(42775)
    expect(a?.items.find((x) => x.itemCode === 'ENGINE_OIL')?.status).toBe('DUE_SOON')
    expect((await getDashboard(t.db, 'b', TODAY))?.items.find((x) => x.itemCode === 'ENGINE_OIL')?.status).toBe('OVERDUE')
  })

  it('차가 없으면 null', async () => {
    expect(await getDashboard(t.db, 'none', TODAY)).toBeNull()
  })
})

describe('getDashboard — 보정 · 계절 · 링크 (계획 4)', () => {
  it('항목마다 상세 주소', async () => {
    const d = await getDashboard(t.db, 'a', TODAY)
    expect(d?.items.find((x) => x.itemCode === 'ENGINE_OIL')?.href).toBe('/maintenance/ENGINE_OIL')
  })

  it('보정 제안: 실측 11/15 42,532 가 생기면 31 → 38, 그대로 두기 후 없음', async () => {
    expect((await getDashboard(t.db, 'a', TODAY))?.calibration).toBeNull()
    await addOdometerReading(t.db, 'a', { date: '2026-11-15', km: 42532 }, TODAY)
    expect((await getDashboard(t.db, 'a', TODAY))?.calibration).toEqual({ currentDailyKm: 31, suggestedDailyKm: 38 })
    await dismissCalibration(t.db, 'a')
    expect((await getDashboard(t.db, 'a', TODAY))?.calibration).toBeNull()
  })

  it('겨울 점검: 가솔린 4개 · 전기 3개, 체크 반영', async () => {
    await setSeasonalCheck(t.db, 'a', 'WINTER_BATTERY', true, TODAY)
    const s = (await getDashboard(t.db, 'a', TODAY))!.seasonal
    expect(s).toMatchObject({ title: '겨울철 점검', months: '11~2월' })
    expect(s.items.map((i) => [i.id, i.checked])).toEqual([
      ['WINTER_BATTERY', true], ['WINTER_ANTIFREEZE', false], ['WINTER_WASHER', false], ['WINTER_TIRE_CHAIN', false],
    ])
    await createVehicleFromOnboarding(t.db, 'b', { ...onboarding, vehicleModelId: 'hyundai-ioniq5', modelYear: 2022, fuelType: 'EV', records: [] }, TODAY)
    expect((await getDashboard(t.db, 'b', TODAY))!.seasonal.items).toHaveLength(3)
  })
})
