import { beforeEach, describe, expect, it } from 'vitest'
import { getDashboard } from '@/server/dashboard/queries'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { createVehicleFromOnboarding } from '@/server/vehicles/onboarding'
import { addMaintenanceRecord, deleteMaintenanceRecord, updateMaintenanceRecord } from '../mutations'

const TODAY = '2026-11-30'
const onboarding = {
  vehicleModelId: 'hyundai-avante-cn7', customModelName: null, modelYear: 2021, fuelType: 'GASOLINE', nickname: '내 아반떼',
  odometerKm: 42000, odometerDate: '2026-11-01', dailyKm: 31,
  records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 33300 }],
}
const done = { date: '2026-11-27', km: 43100, cost: 65000, memo: '엔진오일 교체' }

let t: Awaited<ReturnType<typeof createTestDb>>
const rows = async <T,>(q: string) => (await t.client.query<T>(q)).rows
const count = async (table: string) => (await rows<{ n: number }>(`select count(*)::int n from ${table}`))[0].n
const recordId = async (date: string) =>
  (await rows<{ id: string }>(`select id from maintenance_records where date = '${date}'`))[0].id

beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
  await t.client.exec(`insert into users (id) values ('a'), ('b')`)
  await createVehicleFromOnboarding(t.db, 'a', onboarding, TODAY)
})

describe('addMaintenanceRecord', () => {
  it('정비 완료 → 기록 + MAINTENANCE 실측을 연결하고, 추정 기준이 새 실측이 된다', async () => {
    expect(await addMaintenanceRecord(t.db, 'a', 'ENGINE_OIL', done, TODAY)).toEqual({ ok: true, readingSaved: true })
    const [r] = await rows<{ km: number; source: string; linked: boolean }>(
      `select r.km, r.source, exists(select 1 from maintenance_records m where m.odometer_reading_id = r.id) linked
       from odometer_readings r where r.date = '2026-11-27'`)
    expect(r).toEqual({ km: 43100, source: 'MAINTENANCE', linked: true })
    expect((await getDashboard(t.db, 'a', TODAY))?.vehicle.estimatedKm).toBe(43100 + 31 * 3)
  })

  it('최근 실측보다 이른 날짜 · 작은 km → 기록만 저장, 실측 그대로', async () => {
    const r = await addMaintenanceRecord(t.db, 'a', 'AC_FILTER', { ...done, date: '2026-10-20', km: 41450 }, TODAY)
    expect(r).toEqual({ ok: true, readingSaved: false })
    expect(await count('maintenance_records')).toBe(2)
    expect(await count('odometer_readings')).toBe(1)
    expect((await getDashboard(t.db, 'a', TODAY))?.vehicle.estimatedKm).toBe(42000 + 31 * 29)
  })

  it('미래 날짜(예정 정비)는 기록만 저장하고 실측은 만들지 않는다', async () => {
    const r = await addMaintenanceRecord(t.db, 'a', 'ENGINE_OIL', { ...done, date: '2026-12-20', km: 45000, oilViscosity: '0W-40' }, TODAY)
    expect(r).toEqual({ ok: true, readingSaved: false })
    expect(await count('odometer_readings')).toBe(1)
  })

  it('검증 실패는 INVALID, 저장 안 함', async () => {
    expect(await addMaintenanceRecord(t.db, 'a', 'ENGINE_OIL', { ...done, date: '2026-02-30' }, TODAY))
      .toMatchObject({ ok: false, reason: 'INVALID', fieldErrors: { date: expect.any(String) } })
    expect(await count('maintenance_records')).toBe(1)
  })

  it('내 차 연료에 없는 항목 · 없는 항목 · 차가 없는 사용자 → NOT_FOUND', async () => {
    for (const [user, code] of [['a', 'REDUCER_OIL'], ['a', 'NOPE'], ['b', 'ENGINE_OIL']]) {
      expect(await addMaintenanceRecord(t.db, user, code, done, TODAY)).toEqual({ ok: false, reason: 'NOT_FOUND' })
    }
    expect(await count('maintenance_records')).toBe(1)
  })

  it('기록 insert 가 실패하면 실측도 남지 않는다 (트랜잭션)', async () => {
    await t.client.exec('alter table maintenance_records add constraint t_fail check (km < 0) not valid')
    await expect(addMaintenanceRecord(t.db, 'a', 'ENGINE_OIL', done, TODAY)).rejects.toThrow()
    expect(await count('odometer_readings')).toBe(1)
  })
})

describe('updateMaintenanceRecord', () => {
  beforeEach(async () => { await addMaintenanceRecord(t.db, 'a', 'ENGINE_OIL', done, TODAY) })

  it('연결된 실측도 같이 고친다', async () => {
    const id = await recordId('2026-11-27')
    expect(await updateMaintenanceRecord(t.db, 'a', id, { ...done, date: '2026-11-28', km: 43200, cost: null, memo: null }, TODAY))
      .toEqual({ ok: true, readingRemoved: false })
    expect(await rows(`select date::text, km from odometer_readings where source = 'MAINTENANCE'`)).toEqual([{ date: '2026-11-28', km: 43200 }])
    expect(await rows(`select cost, memo from maintenance_records where id = '${id}'`)).toEqual([{ cost: null, memo: null }])
  })

  it('고친 값이 실측 순서와 어긋나면 연결을 풀고 그 실측을 지운다', async () => {
    const id = await recordId('2026-11-27')
    expect(await updateMaintenanceRecord(t.db, 'a', id, { ...done, km: 41000 }, TODAY)).toEqual({ ok: true, readingRemoved: true })
    expect(await count('odometer_readings')).toBe(1)
    expect(await rows(`select km, odometer_reading_id from maintenance_records where id = '${id}'`)).toEqual([{ km: 41000, odometer_reading_id: null }])
  })

  it('연결 없는 기록(온보딩 월 단위)은 실측을 새로 만들지 않는다', async () => {
    const id = await recordId('2025-12-01')
    expect(await updateMaintenanceRecord(t.db, 'a', id, { date: '2025-12-15', km: 33400, cost: null, memo: null }, TODAY))
      .toEqual({ ok: true, readingRemoved: false })
    expect(await count('odometer_readings')).toBe(2)
  })

  it('남의 기록 id → NOT_FOUND, 그대로', async () => {
    const id = await recordId('2026-11-27')
    expect(await updateMaintenanceRecord(t.db, 'b', id, { ...done, km: 1 }, TODAY)).toEqual({ ok: false, reason: 'NOT_FOUND' })
    expect(await rows(`select km from maintenance_records where id = '${id}'`)).toEqual([{ km: 43100 }])
  })
})

describe('deleteMaintenanceRecord', () => {
  beforeEach(async () => { await addMaintenanceRecord(t.db, 'a', 'ENGINE_OIL', done, TODAY) })

  it('연결된 실측도 지우고, 그 실측의 보정 거절도 함께 사라진다', async () => {
    const id = await recordId('2026-11-27')
    const [reading] = await rows<{ id: string }>(`select id from odometer_readings where source = 'MAINTENANCE'`)
    const [vehicle] = await rows<{ id: string }>(`select id from vehicles`)
    await t.client.exec(`insert into calibration_dismissals values ('${vehicle.id}', '${reading.id}')`)
    expect(await deleteMaintenanceRecord(t.db, 'a', id)).toEqual({ ok: true })
    expect(await count('maintenance_records')).toBe(1)
    expect(await count('odometer_readings')).toBe(1)
    expect(await count('calibration_dismissals')).toBe(0)
  })

  it('남의 기록 id · 없는 id → NOT_FOUND', async () => {
    const id = await recordId('2026-11-27')
    expect(await deleteMaintenanceRecord(t.db, 'b', id)).toEqual({ ok: false, reason: 'NOT_FOUND' })
    expect(await deleteMaintenanceRecord(t.db, 'a', 'no-such-id')).toEqual({ ok: false, reason: 'NOT_FOUND' })
    expect(await count('maintenance_records')).toBe(2)
  })
})
