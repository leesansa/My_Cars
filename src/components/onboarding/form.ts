// 온보딩 화면 상태 → 서버 입력(OnboardingInput 모양)으로 바꾸는 순수 함수들
import { dailyFromMonthly, dailyKmFromCalculator } from '@/lib/domain/odometer'
import type { FuelType, IsoDate } from '@/lib/domain/types'
import { ONBOARDING_RECORD_ITEMS } from '@/lib/validation/onboarding'

export type RecordCode = (typeof ONBOARDING_RECORD_ITEMS)[number]
export const OTHER_MAKER = '기타'

export interface WizardState {
  maker: string
  vehicleModelId: string
  customModelName: string
  modelYear: string
  fuelType: FuelType | ''
  odometerKm: string
  odometerDate: IsoDate
  nickname: string
  habitMode: 'calc' | 'direct'
  commuteOneWayKm: string
  commuteDaysPerWeek: string
  weekendTotalKm: string
  directBasis: 'daily' | 'monthly'
  directKm: string
  records: Record<RecordCode, { mode: 'none' | 'input'; month: string; km: string }>
}

export const RECORD_LABELS: Record<RecordCode, string> = {
  ENGINE_OIL: '엔진오일',
  TIRE_REPLACE: '타이어',
  BRAKE_FLUID: '브레이크액',
  BATTERY_12V: '배터리',
}

export function initialState(today: IsoDate): WizardState {
  const blank = { mode: 'none' as const, month: '', km: '' }
  return {
    maker: '', vehicleModelId: '', customModelName: '', modelYear: '', fuelType: '',
    odometerKm: '', odometerDate: today, nickname: '',
    habitMode: 'calc', commuteOneWayKm: '', commuteDaysPerWeek: '5', weekendTotalKm: '',
    directBasis: 'daily', directKm: '',
    records: { ENGINE_OIL: { ...blank }, TIRE_REPLACE: { ...blank }, BRAKE_FLUID: { ...blank }, BATTERY_12V: { ...blank } },
  }
}

/** 숫자만 남긴다 ('42,000 km' → 42000). 비어 있으면 NaN (검증에서 걸리게) */
export function toNumber(s: string): number {
  const digits = s.replace(/[^\d.]/g, '')
  return digits === '' ? Number.NaN : Number(digits)
}

/** 입력칸 표시용 천 단위 구분 */
export function withCommas(s: string): string {
  const digits = s.replace(/\D/g, '')
  return digits === '' ? '' : Number(digits).toLocaleString('ko-KR')
}

/** 2단계에서 정해지는 일 평균. 계산할 수 없으면 NaN */
export function dailyKmOf(s: WizardState): number {
  if (s.habitMode === 'calc') {
    const [a, d, w] = [toNumber(s.commuteOneWayKm), toNumber(s.commuteDaysPerWeek), toNumber(s.weekendTotalKm)]
    if ([a, d, w].some(Number.isNaN)) return Number.NaN
    return dailyKmFromCalculator({ commuteOneWayKm: a, commuteDaysPerWeek: d, weekendTotalKm: w })
  }
  const v = toNumber(s.directKm)
  if (Number.isNaN(v)) return Number.NaN
  return s.directBasis === 'daily' ? Math.round(v) : dailyFromMonthly(v)
}

export function toInput(s: WizardState, recordCodes: readonly RecordCode[]) {
  const other = s.maker === OTHER_MAKER
  return {
    vehicleModelId: other ? null : s.vehicleModelId || null,
    customModelName: other ? s.customModelName : null,
    modelYear: toNumber(s.modelYear),
    fuelType: s.fuelType,
    nickname: s.nickname,
    odometerKm: toNumber(s.odometerKm),
    odometerDate: s.odometerDate,
    dailyKm: dailyKmOf(s),
    records: recordCodes
      .filter((code) => s.records[code].mode === 'input')
      .map((code) => ({ itemCode: code, month: s.records[code].month, km: toNumber(s.records[code].km) })),
  }
}

/** 오류 경로가 어느 단계에 속하는지 */
export function stepOfField(path: string): 1 | 2 | 3 {
  if (path === 'dailyKm') return 2
  if (path.startsWith('records')) return 3
  return 1
}
