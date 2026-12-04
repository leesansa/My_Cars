import { beforeEach, describe, expect, it } from 'vitest'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { addOdometerReading, applyCalibration, dismissCalibration, updateVehicle } from '../mutations'
import { createVehicleFromOnboarding } from '../onboarding'

const TODAY = '2026-11-26'
const onboarding = {
  vehicleModelId: 'hyundai-avante-cn7', customModelName: null, modelYear: 2021, fuelType: 'GASOLINE', nickname: '내 아반떼',
  odometerKm: 42000, odometerDate: '2026-11-01', dailyKm: 31,
  records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 33300 }],
}
const edit = { vehicleModelId: 'hyundai-avante-cn7', customModelName: null, modelYear: 2021, fuelType: 'GASOLINE', nickname: '새 별명', dailyKm: 40 }

let t: Awaited<ReturnType<typeof createTestDb>>
const one = async <T,>(q: string) => (await t.client.query<T>(q)).rows[0]
const count = async (table: string) => (await one<{ n: number }>(`select count(*)::int n from ${table}`)).n

beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
  await t.client.exec(`insert into users (id) values ('a'), ('b')`)
  await createVehicleFromOnboarding(t.db, 'a', onboarding, TODAY)
})

describe('addOdometerReading', () => {
  it('맞는 값은 MANUAL 실측 추가', async () => {
    expect(await addOdometerReading(t.db, 'a', { date: '2026-11-15', km: 42532 }, TODAY)).toEqual({ ok: true })
    expect(await one(`select km, source from odometer_readings where date = '2026-11-15'`)).toEqual({ km: 42532, source: 'MANUAL' })
  })
  it('감소(이전 실측보다 작음) → INVALID(km), 그대로', async () => {
    expect(await addOdometerReading(t.db, 'a', { date: '2026-11-15', km: 41000 }, TODAY))
      .toMatchObject({ ok: false, reason: 'INVALID', fieldErrors: { km: expect.stringMatching(/맞지 않아요/) } })
    expect(await count('odometer_readings')).toBe(1)
  })
  it('미래 날짜 → INVALID(date), 차가 없으면 NOT_FOUND', async () => {
    expect(await addOdometerReading(t.db, 'a', { date: '2026-11-27', km: 43000 }, TODAY)).toMatchObject({ ok: false, fieldErrors: { date: expect.any(String) } })
    expect(await addOdometerReading(t.db, 'b', { date: '2026-11-15', km: 43000 }, TODAY)).toEqual({ ok: false, reason: 'NOT_FOUND' })
  })
})

describe('보정 (설계 7.6: 11/1 42,000 · 11/15 42,532, 설정 31 → 38)', () => {
  it('바꾸기: 서버가 다시 계산한 38 로 daily_km', async () => {
    await addOdometerReading(t.db, 'a', { date: '2026-11-15', km: 42532 }, TODAY)
    expect(await applyCalibration(t.db, 'a')).toEqual({ ok: true, dailyKm: 38 })
    expect(await one(`select daily_km from vehicles`)).toEqual({ daily_km: 38 })
  })
  it('제안이 없으면 NO_SUGGESTION, 그대로', async () => {
    expect(await applyCalibration(t.db, 'a')).toEqual({ ok: false, reason: 'NO_SUGGESTION' })
    expect(await dismissCalibration(t.db, 'a')).toEqual({ ok: false, reason: 'NO_SUGGESTION' })
    expect(await one(`select daily_km from vehicles`)).toEqual({ daily_km: 31 })
  })
  it('그대로 두기 → 최신 실측 id 로 기록되고, 이후 바꾸기는 NO_SUGGESTION', async () => {
    await addOdometerReading(t.db, 'a', { date: '2026-11-15', km: 42532 }, TODAY)
    expect(await dismissCalibration(t.db, 'a')).toEqual({ ok: true })
    expect(await one(`select r.date::text from calibration_dismissals d join odometer_readings r on r.id = d.dismissed_at_reading_id`)).toEqual({ date: '2026-11-15' })
    expect(await applyCalibration(t.db, 'a')).toEqual({ ok: false, reason: 'NO_SUGGESTION' })
    // 새 실측이 생기면 다시 제안된다
    await addOdometerReading(t.db, 'a', { date: '2026-11-25', km: 42900 }, TODAY)
    expect(await applyCalibration(t.db, 'a')).toMatchObject({ ok: true })
  })
})

describe('updateVehicle', () => {
  it('별명 · 일 평균 변경', async () => {
    expect(await updateVehicle(t.db, 'a', edit, TODAY)).toEqual({ ok: true })
    expect(await one(`select nickname, daily_km from vehicles`)).toEqual({ nickname: '새 별명', daily_km: 40 })
  })
  it('고른 차종에 없는 연료 · 범위 밖 일 평균 → INVALID, 그대로', async () => {
    expect(await updateVehicle(t.db, 'a', { ...edit, fuelType: 'EV' }, TODAY)).toMatchObject({ ok: false, fieldErrors: { fuelType: expect.any(String) } })
    expect(await updateVehicle(t.db, 'a', { ...edit, dailyKm: 0 }, TODAY)).toMatchObject({ ok: false, fieldErrors: { dailyKm: expect.any(String) } })
    expect(await one(`select nickname from vehicles`)).toEqual({ nickname: '내 아반떼' })
  })
  it('전기차로 바꿔도 엔진오일 기록은 남는다', async () => {
    expect(await updateVehicle(t.db, 'a', { ...edit, vehicleModelId: 'hyundai-ioniq5', fuelType: 'EV', modelYear: 2022 }, TODAY)).toEqual({ ok: true })
    expect(await count('maintenance_records')).toBe(1)
  })
  it('구세대 차종 · 오래된 연식으로 바꿀 수 있다', async () => {
    expect(await updateVehicle(t.db, 'a', { ...edit, vehicleModelId: 'hyundai-sonata-nf', modelYear: 2005 }, TODAY)).toEqual({ ok: true })
    expect(await updateVehicle(t.db, 'a', { ...edit, vehicleModelId: null, customModelName: '포니', modelYear: 1975 }, TODAY)).toEqual({ ok: true })
    expect(await one(`select custom_model_name, model_year from vehicles`)).toEqual({ custom_model_name: '포니', model_year: 1975 })
  })
  it('차가 없으면 NOT_FOUND', async () => {
    expect(await updateVehicle(t.db, 'b', edit, TODAY)).toEqual({ ok: false, reason: 'NOT_FOUND' })
  })
})
