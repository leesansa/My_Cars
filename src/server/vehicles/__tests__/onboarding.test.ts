import { beforeEach, describe, expect, it } from 'vitest'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { createVehicleFromOnboarding } from '../onboarding'
import { getUserVehicle, listVehicleModels } from '../queries'

const TODAY = '2026-11-26'
const ok = {
  vehicleModelId: 'hyundai-avante-cn7', customModelName: null, modelYear: 2021, fuelType: 'GASOLINE', nickname: '내 아반떼',
  odometerKm: 42000, odometerDate: '2026-11-01', dailyKm: 31,
  records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 32000 }],
}

let t: Awaited<ReturnType<typeof createTestDb>>
const count = async (table: string) => (await t.client.query<{ n: number }>(`select count(*)::int n from ${table}`)).rows[0].n

beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
  await t.client.exec(`insert into users (id) values ('u1'), ('u2')`)
})

describe('createVehicleFromOnboarding', () => {
  it('차량 · 실측 · 기록을 한 번에 저장한다', async () => {
    const r = await createVehicleFromOnboarding(t.db, 'u1', ok, TODAY)
    expect(r.ok).toBe(true)
    const v = (await t.client.query<Record<string, unknown>>('select * from vehicles')).rows
    expect(v).toHaveLength(1)
    expect(v[0]).toMatchObject({ user_id: 'u1', vehicle_model_id: 'hyundai-avante-cn7', model_year: 2021, fuel_type: 'GASOLINE', nickname: '내 아반떼', daily_km: 31 })
    const reading = (await t.client.query<Record<string, unknown>>('select km, date::text as date, source from odometer_readings')).rows
    expect(reading).toEqual([expect.objectContaining({ km: 42000, date: '2026-11-01', source: 'ONBOARDING' })])
    const rec = (await t.client.query<Record<string, unknown>>('select item_code, date::text as date, km, source, odometer_reading_id from maintenance_records')).rows
    // 온보딩 기록은 월 단위 근사값 → 그 달 1일, 실측과 연결하지 않음 (설계 4.1 사)
    expect(rec).toEqual([expect.objectContaining({ item_code: 'ENGINE_OIL', date: '2025-12-01', km: 32000, source: 'ONBOARDING', odometer_reading_id: null })])
  })

  it('구세대 차종(아반떼 XD 2003년식)도 저장', async () => {
    const r = await createVehicleFromOnboarding(t.db, 'u1', { ...ok, vehicleModelId: 'hyundai-avante-xd', modelYear: 2003, records: [] }, TODAY)
    expect(r.ok).toBe(true)
    expect(await getUserVehicle(t.db, 'u1')).toMatchObject({ vehicleModelId: 'hyundai-avante-xd', modelYear: 2003 })
  })

  it('"기타" 차종은 이름만 저장', async () => {
    const r = await createVehicleFromOnboarding(t.db, 'u1', { ...ok, vehicleModelId: null, customModelName: '포니', modelYear: 1975 }, TODAY)
    expect(r.ok).toBe(true)
    expect((await getUserVehicle(t.db, 'u1'))).toMatchObject({ vehicleModelId: null, customModelName: '포니' })
  })

  it('검증 실패는 INVALID 와 필드 오류, 아무것도 저장 안 함', async () => {
    const r = await createVehicleFromOnboarding(t.db, 'u1', { ...ok, odometerDate: '2026-11-27' }, TODAY)
    expect(r).toMatchObject({ ok: false, reason: 'INVALID', fieldErrors: { odometerDate: expect.any(String) } })
    expect(await count('vehicles')).toBe(0)
  })

  it('전기차에 엔진오일 기록 → INVALID, 저장 안 함', async () => {
    const ev = { ...ok, vehicleModelId: 'hyundai-ioniq5', modelYear: 2022, fuelType: 'EV' }
    const r = await createVehicleFromOnboarding(t.db, 'u1', ev, TODAY)
    expect(r).toMatchObject({ ok: false, reason: 'INVALID', fieldErrors: { 'records.0.itemCode': expect.any(String) } })
    expect(await count('vehicles')).toBe(0)
  })

  it('고른 차종에 없는 연료 · 생산 연식 밖 · 없는 차종 → INVALID', async () => {
    expect(await createVehicleFromOnboarding(t.db, 'u1', { ...ok, fuelType: 'EV', records: [] }, TODAY))
      .toMatchObject({ ok: false, fieldErrors: { fuelType: expect.any(String) } })
    expect(await createVehicleFromOnboarding(t.db, 'u1', { ...ok, modelYear: 2018 }, TODAY))
      .toMatchObject({ ok: false, fieldErrors: { modelYear: expect.any(String) } })
    expect(await createVehicleFromOnboarding(t.db, 'u1', { ...ok, vehicleModelId: 'no-such-model' }, TODAY))
      .toMatchObject({ ok: false, fieldErrors: { vehicleModelId: expect.any(String) } })
    expect(await count('vehicles')).toBe(0)
  })

  it('이미 차가 있으면 ALREADY_REGISTERED, 두 번째 차는 생기지 않는다', async () => {
    await createVehicleFromOnboarding(t.db, 'u1', ok, TODAY)
    expect(await createVehicleFromOnboarding(t.db, 'u1', ok, TODAY)).toEqual({ ok: false, reason: 'ALREADY_REGISTERED' })
    expect(await count('vehicles')).toBe(1)
  })

  it('동시에 두 번 제출해도 차는 한 대', async () => {
    await Promise.all([createVehicleFromOnboarding(t.db, 'u1', ok, TODAY), createVehicleFromOnboarding(t.db, 'u1', ok, TODAY)])
    expect(await count('vehicles')).toBe(1)
  })

  it('기록 저장이 실패하면 차량 · 실측도 남지 않는다 (트랜잭션)', async () => {
    // 검증은 통과하고 insert 에서만 실패하게 만든다
    await t.client.exec('alter table maintenance_records add constraint t_fail check (km < 0)')
    await expect(createVehicleFromOnboarding(t.db, 'u1', ok, TODAY)).rejects.toThrow()
    expect(await count('vehicles')).toBe(0)
    expect(await count('odometer_readings')).toBe(0)
  })
})

describe('queries', () => {
  it('getUserVehicle 은 자기 차만', async () => {
    await createVehicleFromOnboarding(t.db, 'u1', ok, TODAY)
    await createVehicleFromOnboarding(t.db, 'u2', { ...ok, nickname: '남의 차' }, TODAY)
    expect((await getUserVehicle(t.db, 'u1'))?.nickname).toBe('내 아반떼')
    expect(await getUserVehicle(t.db, 'nobody')).toBeNull()
  })

  it('listVehicleModels 는 시드 차종 전체를 제조사 → 모델 순으로', async () => {
    const list = await listVehicleModels(t.db)
    expect(list.length).toBeGreaterThanOrEqual(60)
    expect(list.find((m) => m.id === 'hyundai-avante-cn7')).toMatchObject({ maker: '현대', name: '아반떼', generation: 'CN7', fuelTypes: ['GASOLINE', 'HYBRID', 'LPG'] })
    const keys = list.map((m) => `${m.maker}|${m.name}`)
    expect(keys).toEqual([...keys].sort((a, b) => a.localeCompare(b, 'ko')))
  })
})
