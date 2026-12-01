import { describe, expect, it } from 'vitest'
import { parseOnboarding } from '@/lib/onboarding/schema'
import { clearTouchedErrors, dailyKmOf, initialState, OTHER_MAKER, stateFromVehicle, stepErrors, stepOfField, toInput, toNumber, withCommas } from '../form'

const TODAY = '2026-11-26'
const filled = () => ({
  ...initialState(TODAY),
  maker: '현대', vehicleModelId: 'hyundai-avante-cn7', modelYear: '2021', fuelType: 'GASOLINE' as const,
  odometerKm: '42,000', odometerDate: '2026-11-01', nickname: '내 아반떼',
  commuteOneWayKm: '18', commuteDaysPerWeek: '5', weekendTotalKm: '40',
})

describe('온보딩 화면 상태 → 입력', () => {
  it('숫자 정리', () => {
    expect(toNumber('42,000 km')).toBe(42000)
    expect(toNumber('')).toBeNaN()
    expect(withCommas('42000')).toBe('42,000')
    expect(withCommas('abc')).toBe('')
  })

  it('계산기 (18×2×5+40)/7 = 31, 직접 입력 월 940 → 일 31', () => {
    expect(dailyKmOf(filled())).toBe(31)
    expect(dailyKmOf({ ...filled(), habitMode: 'direct', directBasis: 'monthly', directKm: '940' })).toBe(31)
    expect(dailyKmOf({ ...filled(), weekendTotalKm: '' })).toBeNaN()
  })

  it('채운 상태는 서버 검증을 통과하고, 기록은 "기록 입력"을 고른 것만', () => {
    const s = filled()
    s.records.ENGINE_OIL = { mode: 'input', month: '2025-12', km: '32,000' }
    s.records.TIRE_REPLACE = { mode: 'none', month: '2024-01', km: '1' }
    const input = toInput(s, ['ENGINE_OIL', 'TIRE_REPLACE'])
    expect(input.records).toEqual([{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 32000 }])
    expect(parseOnboarding(input, TODAY).ok).toBe(true)
  })

  it('"기타"는 모델 id 대신 이름', () => {
    const input = toInput({ ...filled(), maker: OTHER_MAKER, customModelName: '포니' }, [])
    expect(input).toMatchObject({ vehicleModelId: null, customModelName: '포니' })
  })

  it('고친 칸의 오류만 지운다 (차종 칸은 모델 오류도, 기록은 전부, 주행 습관 칸은 일 평균 오류)', () => {
    const errors = { maker: 'a', vehicleModelId: 'b', odometerKm: 'c', dailyKm: 'd', 'records.0.km': 'e', 'records.1.month': 'f' }
    expect(clearTouchedErrors(errors, ['odometerKm'])).toEqual({ maker: 'a', vehicleModelId: 'b', dailyKm: 'd', 'records.0.km': 'e', 'records.1.month': 'f' })
    expect(Object.keys(clearTouchedErrors(errors, ['maker']))).not.toContain('vehicleModelId')
    expect(Object.keys(clearTouchedErrors(errors, ['records']))).toEqual(['maker', 'vehicleModelId', 'odometerKm', 'dailyKm'])
    expect(Object.keys(clearTouchedErrors(errors, ['commuteOneWayKm']))).not.toContain('dailyKm')
  })

  it('단계별 오류: 그 단계 칸의 오류만', () => {
    const s = { ...filled(), odometerKm: '', weekendTotalKm: '' }
    expect(Object.keys(stepErrors(s, [], TODAY, 1))).toEqual(['odometerKm'])
    expect(Object.keys(stepErrors(s, [], TODAY, 2))).toEqual(['dailyKm'])
    expect(stepErrors(filled(), [], TODAY, 1)).toEqual({})
  })

  it('오류 경로의 단계', () => {
    expect(['odometerKm', 'dailyKm', 'records.0.km'].map(stepOfField)).toEqual([1, 2, 3])
  })
})

describe('설정 차량 수정: 저장된 차 → 폼 상태', () => {
  const models = [{ id: 'hyundai-avante-cn7', maker: '현대', name: '아반떼', generation: 'CN7', yearFrom: 2020, yearTo: null, fuelTypes: ['GASOLINE' as const] }]
  const saved = { vehicleModelId: 'hyundai-avante-cn7', customModelName: null, modelYear: 2021, fuelType: 'GASOLINE' as const, nickname: '내 아반떼', dailyKm: 31 }

  it('다시 입력으로 바꾸면 저장된 값 그대로', () => {
    const input = toInput(stateFromVehicle(saved, models, TODAY), [])
    expect(input).toMatchObject(saved)
  })

  it('목록에 없는 차는 기타 · 별명 없음은 빈칸', () => {
    const other = { ...saved, vehicleModelId: null, customModelName: '포니', nickname: null }
    const s = stateFromVehicle(other, models, TODAY)
    expect(s).toMatchObject({ maker: OTHER_MAKER, customModelName: '포니', nickname: '' })
    expect(toInput(s, [])).toMatchObject({ vehicleModelId: null, customModelName: '포니', dailyKm: 31 })
  })
})
