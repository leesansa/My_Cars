import { describe, expect, it } from 'vitest'
import { MAINTENANCE_RULES } from '../../../server/db/seeds/maintenance'
import { applicableRules, evaluateVehicle } from '../rules'
import type { ItemResult, RecordEntry, VehicleInput } from '../types'

const base: VehicleInput = {
  modelYear: 2021, fuelType: 'GASOLINE', vehicleModelId: null, dailyKm: 31,
  readings: [{ id: 'r1', date: '2026-11-01', km: 42000 }], records: [] as RecordEntry[],
}
const TODAY = '2026-11-26'
const get = (res: ItemResult[], code: string) => res.find((x) => x.itemCode === code)!
const evalItem = (input: VehicleInput, code: string) => get(evaluateVehicle(input, MAINTENANCE_RULES, TODAY), code)

describe('evaluateVehicle — 기록 기준', () => {
  it('설계 7.5 예시: 엔진오일 DUE_SOON, 예상일은 기간 기준 12/1', () => {
    const withOil = { ...base, records: [{ id: 'm1', itemCode: 'ENGINE_OIL', date: '2025-12-01', km: 33300 }] }
    expect(evalItem(withOil, 'ENGINE_OIL')).toMatchObject({
      basis: 'RECORD', cycleKey: 'm1', lastDoneKm: 33300, lastDoneDate: '2025-12-01',
      nextDueKm: 43300, nextDueDate: '2026-12-01', remainingKm: 525, remainingDays: 5,
      expectedDate: '2026-12-01', expectedBy: 'PERIOD', status: 'DUE_SOON',
    })
  })

  it('같은 항목 기록이 여럿이면 날짜 → km 순으로 최신을 쓴다', () => {
    const recs = [
      { id: 'new', itemCode: 'ENGINE_OIL', date: '2026-06-01', km: 38000 },
      { id: 'old', itemCode: 'ENGINE_OIL', date: '2025-12-01', km: 33300 },
      { id: 'same-day-less', itemCode: 'ENGINE_OIL', date: '2026-06-01', km: 37900 },
    ]
    expect(evalItem({ ...base, records: recs }, 'ENGINE_OIL').cycleKey).toBe('new')
  })

  it('거리가 먼저 오면 예상일은 거리 기준 (today + ceil(남은 km ÷ 일 평균))', () => {
    const r = { ...base, records: [{ id: 'm1', itemCode: 'ENGINE_OIL', date: '2026-10-01', km: 42000 }] }
    // 남은 52,000 − 42,775 = 9,225km → ceil(9225/31)=298일 → 2027-09-20, 기간 2027-10-01
    expect(evalItem(r, 'ENGINE_OIL')).toMatchObject({ expectedDate: '2027-09-20', expectedBy: 'DISTANCE', status: 'OK' })
  })

  it('진행률은 거리 · 기간 중 큰 쪽 (1 을 넘을 수 있다)', () => {
    const r = { ...base, records: [{ id: 'm1', itemCode: 'ENGINE_OIL', date: '2024-11-26', km: 20000 }] }
    // 거리 (42775−20000)/10000 = 2.2775, 기간 730/365 = 2
    expect(evalItem(r, 'ENGINE_OIL').progress).toBeCloseTo(2.2775)
    expect(evalItem(r, 'ENGINE_OIL').status).toBe('OVERDUE')
  })
})

describe('evaluateVehicle — 기록 없음', () => {
  it('추정 기준(7.3): 42,775km → 다음 50,000km, guess-4, 기간은 연식 1/1 부터 배수', () => {
    expect(evalItem(base, 'ENGINE_OIL')).toMatchObject({
      basis: 'GUESS', cycleKey: 'guess-4', lastDoneKm: 40000, nextDueKm: 50000,
      lastDoneDate: '2026-01-01', nextDueDate: '2027-01-01', remainingKm: 7225, remainingDays: 36, status: 'OK',
    })
  })

  it('아주 오래된 연식(1970)도 기간 배수가 오늘 안쪽으로 맞춰진다', () => {
    expect(evalItem({ ...base, modelYear: 1970 }, 'ENGINE_OIL')).toMatchObject({
      basis: 'GUESS', lastDoneDate: '2026-01-01', nextDueDate: '2027-01-01', status: 'OK',
    })
  })

  it('추정 기준 항목은 OVERDUE 가 되지 않는다', () => {
    expect(evaluateVehicle(base, MAINTENANCE_RULES, TODAY).some((x) => x.basis === 'GUESS' && x.status === 'OVERDUE')).toBe(false)
  })

  it('거리 주기만 있는 항목도 추정한다 (기간 필드는 null)', () => {
    expect(evalItem(base, 'TIRE_ROTATION')).toMatchObject({
      basis: 'GUESS', cycleKey: 'guess-4', nextDueKm: 50000, nextDueDate: null, remainingDays: null, expectedBy: 'DISTANCE',
    })
  })

  it('기간 주기만 있는 항목은 UNKNOWN', () => {
    expect(evalItem(base, 'BATTERY_12V')).toMatchObject({
      status: 'UNKNOWN', basis: 'NONE', cycleKey: null, nextDueKm: null, nextDueDate: null, expectedDate: null, progress: 0,
    })
  })
})

describe('evaluateVehicle — 상태 경계값 (브레이크액 40,000km · 24개월)', () => {
  const brake = (date: string, km: number) => ({ ...base, records: [{ id: 'b1', itemCode: 'BRAKE_FLUID', date, km }] })
  it('남은 기간 0일 → OVERDUE', () => {
    expect(evalItem(brake('2024-11-26', 30000), 'BRAKE_FLUID').status).toBe('OVERDUE')
  })
  it('남은 기간 30일 → DUE_SOON', () => {
    expect(evalItem(brake('2024-12-26', 30000), 'BRAKE_FLUID').status).toBe('DUE_SOON')
  })
  it('남은 기간 31일 → OK', () => {
    expect(evalItem(brake('2024-12-27', 30000), 'BRAKE_FLUID').status).toBe('OK')
  })
  it('남은 거리가 정확히 10%(4,000km) → DUE_SOON', () => {
    expect(evalItem(brake('2025-06-01', 6775), 'BRAKE_FLUID').status).toBe('DUE_SOON')
  })
  it('남은 거리 0km → OVERDUE', () => {
    expect(evalItem(brake('2025-06-01', 2775), 'BRAKE_FLUID').status).toBe('OVERDUE')
  })
  it('곧 교체 임계값은 최소 500km (주기 10% 가 더 작을 때)', () => {
    const custom = [{ itemCode: 'X', fuelType: 'GASOLINE' as const, vehicleModelId: null, intervalKm: 3000, intervalMonths: null }]
    const at = (km: number) => evaluateVehicle({ ...base, records: [{ id: 'x', itemCode: 'X', date: '2026-11-01', km }] }, custom, TODAY)[0].status
    expect(at(42775 + 500 - 3000)).toBe('DUE_SOON') // 남은 500
    expect(at(42775 + 501 - 3000)).toBe('OK') // 남은 501
  })
})

describe('evaluateVehicle — 연료 · 입력 검사', () => {
  it('전기차는 엔진오일이 없고, 엔진오일 기록이 있어도 무시한다', () => {
    const ev = { ...base, fuelType: 'EV' as const, records: [{ id: 'x', itemCode: 'ENGINE_OIL', date: '2026-01-01', km: 40000 }] }
    expect(evaluateVehicle(ev, MAINTENANCE_RULES, TODAY).map((x) => x.itemCode)).not.toContain('ENGINE_OIL')
  })
  it('결과는 적용 규칙 순서대로', () => {
    expect(evaluateVehicle(base, MAINTENANCE_RULES, TODAY).map((x) => x.itemCode).slice(0, 3)).toEqual(['ENGINE_OIL', 'AC_FILTER', 'AIR_CLEANER'])
  })
  it('일 평균이 유효 범위(1~500 정수)가 아니면 오류', () => {
    expect(() => evaluateVehicle({ ...base, dailyKm: 0 }, MAINTENANCE_RULES, TODAY)).toThrow()
    expect(() => evaluateVehicle({ ...base, dailyKm: 30.5 }, MAINTENANCE_RULES, TODAY)).toThrow()
  })
})

describe('applicableRules', () => {
  const custom = [...MAINTENANCE_RULES, { itemCode: 'ENGINE_OIL', fuelType: 'GASOLINE' as const, vehicleModelId: 'm-avante', intervalKm: 15000, intervalMonths: 12 }]
  it('차종 지정 행이 일반 행보다 우선', () => {
    expect(applicableRules(custom, 'GASOLINE', 'm-avante').find((r) => r.itemCode === 'ENGINE_OIL')?.intervalKm).toBe(15000)
    expect(applicableRules(custom, 'GASOLINE', 'm-avante').filter((r) => r.itemCode === 'ENGINE_OIL')).toHaveLength(1)
  })
  it('차종이 다르거나 없으면 일반 행', () => {
    expect(applicableRules(custom, 'GASOLINE', null).find((r) => r.itemCode === 'ENGINE_OIL')?.intervalKm).toBe(10000)
    expect(applicableRules(custom, 'GASOLINE', 'm-other').find((r) => r.itemCode === 'ENGINE_OIL')?.intervalKm).toBe(10000)
  })
})
