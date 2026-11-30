import { describe, expect, it } from 'vitest'
import { FUEL_TYPES, type FuelType } from '../../../../lib/domain/types'
import { MAINTENANCE_ITEMS, MAINTENANCE_RULES, SEASONAL_ITEMS } from '../maintenance'

const rule = (code: string, fuel: FuelType) => MAINTENANCE_RULES.find((r) => r.itemCode === code && r.fuelType === fuel)

describe('MAINTENANCE_RULES (설계 6.2)', () => {
  it('연료에 맞지 않는 항목은 행이 없다', () => {
    expect(rule('ENGINE_OIL', 'EV')).toBeUndefined()
    expect(rule('FUEL_FILTER', 'GASOLINE')).toBeUndefined()
  })
  it('표의 주기와 예외 행', () => {
    expect(rule('ENGINE_OIL', 'GASOLINE')).toMatchObject({ intervalKm: 10000, intervalMonths: 12 })
    expect(rule('TIRE_REPLACE', 'EV')).toMatchObject({ intervalKm: 40000, intervalMonths: 60 })
    expect(rule('TIRE_REPLACE', 'DIESEL')).toMatchObject({ intervalKm: 50000, intervalMonths: 60 })
    expect(rule('BRAKE_PAD', 'HYBRID')).toMatchObject({ intervalKm: 30000, intervalMonths: null })
    expect(rule('BRAKE_PAD', 'LPG')).toMatchObject({ intervalKm: 20000, intervalMonths: null })
    expect(rule('REDUCER_OIL', 'EV')).toMatchObject({ intervalKm: 120000 })
    expect(rule('BATTERY_12V', 'EV')).toMatchObject({ intervalKm: null, intervalMonths: 36 })
  })
  it('"전체" 항목은 연료 5종 모두', () => {
    expect(FUEL_TYPES.every((f) => rule('AC_FILTER', f))).toBe(true)
  })
  it('모든 행이 주기를 하나 이상 갖고, 항목 · 연료 조합이 겹치지 않고, 차종 지정이 없다', () => {
    expect(MAINTENANCE_RULES.every((r) => r.intervalKm !== null || r.intervalMonths !== null)).toBe(true)
    expect(new Set(MAINTENANCE_RULES.map((r) => `${r.itemCode}:${r.fuelType}`)).size).toBe(MAINTENANCE_RULES.length)
    expect(MAINTENANCE_RULES.every((r) => r.vehicleModelId === null)).toBe(true)
  })
  it('규칙의 항목은 모두 MAINTENANCE_ITEMS 에 있다', () => {
    expect(MAINTENANCE_RULES.every((r) => MAINTENANCE_ITEMS.some((i) => i.code === r.itemCode))).toBe(true)
  })
})

describe('MAINTENANCE_ITEMS', () => {
  it('15개, 코드 중복 없음, 설명 있음', () => {
    expect(MAINTENANCE_ITEMS).toHaveLength(15)
    expect(new Set(MAINTENANCE_ITEMS.map((i) => i.code)).size).toBe(15)
    expect(MAINTENANCE_ITEMS.every((i) => i.description.length > 0)).toBe(true)
  })
})

describe('SEASONAL_ITEMS (설계 6.3)', () => {
  it('점검 하나가 한 행, id 중복 없음', () => {
    expect(SEASONAL_ITEMS).toHaveLength(14)
    expect(new Set(SEASONAL_ITEMS.map((i) => i.id)).size).toBe(SEASONAL_ITEMS.length)
  })
  it('냉각수 · 부동액 점검은 전기차 제외', () => {
    const excluded = SEASONAL_ITEMS.filter((i) => i.excludedFuelTypes.includes('EV')).map((i) => i.label)
    expect(excluded).toHaveLength(2)
    expect(excluded.some((l) => l.includes('냉각수'))).toBe(true)
    expect(excluded.some((l) => l.includes('부동액'))).toBe(true)
  })
})
