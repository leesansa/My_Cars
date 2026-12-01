import { describe, expect, it } from 'vitest'
import { MAINTENANCE_RULES } from '@/server/db/seeds/maintenance'
import { evaluateVehicle } from '../../domain/rules'
import type { ItemResult, RecordEntry, VehicleInput } from '../../domain/types'
import { toItemView } from '../view'

const TODAY = '2026-11-26'
const base: VehicleInput = {
  modelYear: 2021, fuelType: 'GASOLINE', vehicleModelId: null, dailyKm: 31,
  readings: [{ id: 'r1', date: '2026-11-01', km: 42000 }], records: [] as RecordEntry[],
}
const result = (records: RecordEntry[], code: string): ItemResult =>
  evaluateVehicle({ ...base, records }, MAINTENANCE_RULES, TODAY).find((x) => x.itemCode === code)!

describe('toItemView', () => {
  it('설계 7.5 엔진오일: 곧 교체, 약 525km 남음 · 12/1 예상 (기간 기준)', () => {
    const r = result([{ id: 'm1', itemCode: 'ENGINE_OIL', date: '2025-12-01', km: 33300 }], 'ENGINE_OIL')
    expect(toItemView(r, { name: '엔진오일·오일필터' }, { intervalMonths: 12 }, TODAY)).toEqual({
      itemCode: 'ENGINE_OIL', name: '엔진오일·오일필터', status: 'DUE_SOON', statusLabel: '곧 교체', guessed: false,
      summary: '약 525km 남음', attentionSummary: '약 525km 남음 · 12/1 예상',
      progressPercent: 99, expectedLabel: '12/1', expectedByLabel: '기간 기준', href: '/maintenance/ENGINE_OIL',
    })
  })

  it('기간 초과: 기간 초과 · 24개월 경과, 진행률 100% 이상, 예상일 뒤에 "예상"을 붙이지 않음', () => {
    const r = result([{ id: 'b1', itemCode: 'BRAKE_FLUID', date: '2024-11-26', km: 30000 }], 'BRAKE_FLUID')
    const v = toItemView(r, { name: '브레이크액' }, { intervalMonths: 24 }, TODAY)
    expect(v).toMatchObject({ status: 'OVERDUE', statusLabel: '교체 필요', summary: '기간 초과 · 24개월 경과', attentionSummary: '기간 초과 · 24개월 경과', expectedLabel: '11/26' })
    expect(v.progressPercent).toBeGreaterThanOrEqual(100)
  })

  it('거리 초과: 약 N km 초과', () => {
    const r = result([{ id: 'b1', itemCode: 'BRAKE_FLUID', date: '2026-06-01', km: 2000 }], 'BRAKE_FLUID')
    expect(toItemView(r, { name: '브레이크액' }, { intervalMonths: 24 }, TODAY).summary).toBe('약 775km 초과')
  })

  it('거리 주기가 없는 항목은 남은 일수 (와이퍼 기록 있음)', () => {
    const r = result([{ id: 'w1', itemCode: 'WIPER', date: '2026-01-10', km: 30000 }], 'WIPER')
    // 2027-01-10 까지 45일
    expect(toItemView(r, { name: '와이퍼 블레이드' }, { intervalMonths: 12 }, TODAY)).toMatchObject({
      summary: '약 45일 남음', attentionSummary: '약 45일 남음 · 2027/01 예상', expectedLabel: '2027/01', expectedByLabel: '기간 기준',
    })
  })

  it('정보 없음(배터리, 기록 없음): 안내 문구, 진행률 없음, 예상일 —', () => {
    expect(toItemView(result([], 'BATTERY_12V'), { name: '12V 배터리' }, { intervalMonths: 36 }, TODAY)).toMatchObject({
      status: 'UNKNOWN', statusLabel: '정보 없음', summary: '마지막 교체 시기를 알려주세요', progressPercent: null, expectedLabel: '—', expectedByLabel: null,
    })
  })

  it('기록이 없으면 추정 기준(guessed)', () => {
    expect(toItemView(result([], 'TIRE_ROTATION'), { name: '타이어 위치 교환' }, { intervalMonths: null }, TODAY)).toMatchObject({
      guessed: true, summary: '약 7,225km 남음', expectedByLabel: '거리 기준',
    })
  })
})
