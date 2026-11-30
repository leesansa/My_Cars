import { describe, expect, it } from 'vitest'
import { ONBOARDING_RECORD_ITEMS, onboardingSchema, parseOnboarding } from '../onboarding'

const TODAY = '2026-11-26'
const ok = {
  vehicleModelId: 'hyundai-avante-cn7', customModelName: null, modelYear: 2021, fuelType: 'GASOLINE', nickname: '내 아반떼',
  odometerKm: 42000, odometerDate: '2026-11-01', dailyKm: 31,
  records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 32000 }],
}

describe('onboardingSchema (설계 12장)', () => {
  it('올바른 입력은 통과', () => {
    expect(onboardingSchema(TODAY).safeParse(ok).success).toBe(true)
  })

  it('기준일 오늘 · 기록 이번 달 · km 0 · 기록 km = 계기판 km 는 경계값으로 통과', () => {
    const edge = { ...ok, odometerDate: TODAY, odometerKm: 0, records: [{ itemCode: 'ENGINE_OIL', month: '2026-11', km: 0 }] }
    expect(onboardingSchema(TODAY).safeParse(edge).success).toBe(true)
    expect(onboardingSchema(TODAY).safeParse({ ...ok, records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 42000 }] }).success).toBe(true)
  })

  it('"기타" 차종은 모델 id 없이 이름으로', () => {
    expect(onboardingSchema(TODAY).safeParse({ ...ok, vehicleModelId: null, customModelName: '포니' }).success).toBe(true)
  })

  it('별명 · 기록은 없어도 된다', () => {
    expect(onboardingSchema(TODAY).safeParse({ ...ok, nickname: null, records: [] }).success).toBe(true)
  })

  it.each([
    ['미래 기준일', { odometerDate: '2026-11-27' }],
    ['없는 날짜', { odometerDate: '2026-02-30' }],
    ['일 평균 0', { dailyKm: 0 }],
    ['일 평균 501', { dailyKm: 501 }],
    ['일 평균 소수', { dailyKm: 30.5 }],
    ['주행거리 음수', { odometerKm: -1 }],
    ['주행거리 200만 초과', { odometerKm: 2_000_001 }],
    ['연식 1989', { modelYear: 1989 }],
    ['연식 내후년', { modelYear: 2028 }],
    ['미래 월 기록', { records: [{ itemCode: 'ENGINE_OIL', month: '2026-12', km: 1 }] }],
    ['계기판보다 큰 기록 km', { records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 42001 }] }],
    ['온보딩 항목이 아닌 기록', { records: [{ itemCode: 'WIPER', month: '2025-12', km: 1 }] }],
    ['같은 항목 두 번', { records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 1 }, { itemCode: 'ENGINE_OIL', month: '2025-11', km: 1 }] }],
    ['차종도 이름도 없음', { vehicleModelId: null, customModelName: null }],
    ['차종과 이름 둘 다', { customModelName: '포니' }],
    ['이름 41자', { vehicleModelId: null, customModelName: 'ㄱ'.repeat(41) }],
    ['별명 21자', { nickname: 'ㄱ'.repeat(21) }],
    ['없는 연료', { fuelType: 'HYDROGEN' }],
  ])('%s → 거부', (_, bad) => {
    expect(onboardingSchema(TODAY).safeParse({ ...ok, ...bad }).success).toBe(false)
  })

  it('빈 별명 · 앞뒤 공백은 정리된다', () => {
    const r = onboardingSchema(TODAY).safeParse({ ...ok, nickname: '  ' })
    expect(r.success && r.data.nickname).toBe(null)
  })
})

describe('parseOnboarding', () => {
  it('실패하면 필드 경로별 한국어 오류', () => {
    const r = parseOnboarding({ ...ok, dailyKm: 0, records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 50000 }] }, TODAY)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.fieldErrors.dailyKm).toMatch(/1~500/)
    expect(r.fieldErrors['records.0.km']).toBeTruthy()
  })
  it('빈 1단계: 숫자칸은 한국어 문구, 모델 미선택도 다른 오류와 함께 나온다', () => {
    const empty = { ...ok, vehicleModelId: null, customModelName: null, modelYear: Number.NaN, odometerKm: Number.NaN }
    const r = parseOnboarding(empty, TODAY)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.fieldErrors).toMatchObject({ modelYear: '연식을 골라 주세요', odometerKm: '계기판 주행거리를 입력해 주세요', vehicleModelId: expect.any(String) })
    expect(Object.values(r.fieldErrors).join()).not.toMatch(/[a-zA-Z]{4,}/)
  })
  it('온보딩 기록 항목은 엔진오일 · 타이어 · 브레이크액 · 배터리', () => {
    expect(ONBOARDING_RECORD_ITEMS).toEqual(['ENGINE_OIL', 'TIRE_REPLACE', 'BRAKE_FLUID', 'BATTERY_12V'])
  })
})
