import { describe, expect, it } from 'vitest'
import { MAINTENANCE_RULES } from '@/server/db/seeds/maintenance'
import { evaluateVehicle } from '../../domain/rules'
import type { RecordEntry, VehicleInput } from '../../domain/types'
import { toItemDetail } from '../view'

const TODAY = '2026-11-26'
const base: VehicleInput = {
  modelYear: 2021, fuelType: 'GASOLINE', vehicleModelId: null, dailyKm: 31,
  readings: [{ id: 'r1', date: '2026-11-01', km: 42000 }], records: [] as RecordEntry[],
}
const oil = { id: 'm1', itemCode: 'ENGINE_OIL', date: '2025-12-01', km: 33300 }
const detail = (code: string, records: RecordEntry[], rule: { intervalKm: number | null; intervalMonths: number | null }) =>
  toItemDetail({
    result: evaluateVehicle({ ...base, records }, MAINTENANCE_RULES, TODAY).find((r) => r.itemCode === code)!,
    item: { name: '엔진오일·오일필터', description: '설명' },
    rule, dailyKm: 31, estimatedKm: 42775, today: TODAY,
  })

describe('toItemDetail (Figma 10:90 과 같은 값)', () => {
  it('설계 7.5 엔진오일', () => {
    expect(detail('ENGINE_OIL', [oil], { intervalKm: 10000, intervalMonths: 12 })).toMatchObject({
      status: 'DUE_SOON', statusLabel: '곧 교체', guessed: false,
      nextDueLabel: '12월 1일', nextDueBasis: '기간 기준 · 11/26 현재', remainingDays: '5일', remainingKm: '약 525 km',
      basis: [
        { label: '마지막 교체', value: '2025/12/01 · 33,300 km' },
        { label: '적용 교체 주기', value: '10,000 km 또는 12개월' },
        { label: '다음 교체 거리', value: '43,300 km' },
        { label: '추정 주행거리', value: '42,775 km' },
      ],
      byPeriod: '12/1', byDistance: '12/13',
    })
  })

  it('기록 없는 거리 주기 항목: 추정 기준, 기간 기준 없음', () => {
    const d = detail('TIRE_ROTATION', [], { intervalKm: 10000, intervalMonths: null })
    expect(d).toMatchObject({ guessed: true, byPeriod: null, remainingDays: '—' })
    expect(d.basis[0]).toEqual({ label: '마지막 교체', value: '기록 없음 · 연식 기준 추정' })
    expect(d.basis[1]).toEqual({ label: '적용 교체 주기', value: '10,000 km' })
  })

  it('정보 없음(배터리): 예정일 —, 마지막 교체 안내', () => {
    const d = detail('BATTERY_12V', [], { intervalKm: null, intervalMonths: 36 })
    expect(d).toMatchObject({ status: 'UNKNOWN', nextDueLabel: '—', remainingKm: '—', byDistance: null })
    expect(d.basis[0].value).toBe('마지막 교체 시기를 알려주세요')
    expect(d.basis[1].value).toBe('36개월')
  })

  it('지난 항목: 남은 기간 · 거리를 "지남 · 초과"로, 다른 해 예정일은 연도 포함', () => {
    const d = detail('ENGINE_OIL', [{ ...oil, date: '2024-11-01', km: 20000 }], { intervalKm: 10000, intervalMonths: 12 })
    expect(d).toMatchObject({ status: 'OVERDUE', remainingDays: '390일 지남', remainingKm: '약 12,775 km 초과', nextDueLabel: '2025년 10월 10일' })
  })
})

describe('toItemDetail — 예정일 당일', () => {
  it('남은 기간 0일은 "오늘"', () => {
    const r = evaluateVehicle({ ...base, records: [oil] }, MAINTENANCE_RULES, '2026-12-01').find((x) => x.itemCode === 'ENGINE_OIL')!
    const d = toItemDetail({ result: r, item: { name: 'x', description: '' }, rule: { intervalKm: 10000, intervalMonths: 12 }, dailyKm: 31, estimatedKm: 42930, today: '2026-12-01' })
    expect(d.remainingDays).toBe('오늘')
  })
})
