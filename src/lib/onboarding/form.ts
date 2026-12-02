// 온보딩 화면 상태 → 서버 입력(OnboardingInput 모양)으로 바꾸는 순수 함수들
import { dailyFromMonthly, dailyKmFromCalculator } from '@/lib/domain/odometer'
import type { FuelType, IsoDate } from '@/lib/domain/types'
import { type FieldErrors, ONBOARDING_RECORD_ITEMS, parseOnboarding } from './schema'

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

/** 설정의 차량 수정: 저장된 차를 폼 상태로. 주행 습관은 지금 일 평균을 '직접 입력'에 넣어 둔다 */
export function stateFromVehicle(
  v: { vehicleModelId: string | null; customModelName: string | null; modelYear: number; fuelType: FuelType; nickname: string | null; dailyKm: number },
  models: { id: string; maker: string }[],
  today: IsoDate,
): WizardState {
  const maker = models.find((m) => m.id === v.vehicleModelId)?.maker ?? OTHER_MAKER
  return {
    ...initialState(today),
    maker, vehicleModelId: v.vehicleModelId ?? '', customModelName: v.customModelName ?? '',
    modelYear: String(v.modelYear), fuelType: v.fuelType, nickname: v.nickname ?? '',
    habitMode: 'direct', directBasis: 'daily', directKm: String(v.dailyKm),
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

/** 고친 칸의 오류는 바로 지운다 (차종 칸은 모델 오류도, 기록은 기록 오류 전부, 주행 습관 칸은 일 평균 오류) */
export function clearTouchedErrors(errors: FieldErrors, touched: string[]): FieldErrors {
  return Object.fromEntries(Object.entries(errors).filter(([k]) =>
    !touched.includes(k)
    && !(k === 'vehicleModelId' && touched.some((t) => ['maker', 'customModelName'].includes(t)))
    && !(k.startsWith('records') && touched.includes('records'))
    && !(k === 'dailyKm' && touched.some((t) => /commute|weekend|direct|habit/.test(t)))))
}

/** 오류 요약에 오르는 입력칸 id 와 라벨 (화면 순서) */
const STEP1_FIELDS = [
  ['maker', '제조사'], ['vehicleModelId', '모델'], ['customModelName', '모델명'], ['modelYear', '연식'],
  ['fuelType', '연료'], ['odometerKm', '계기판 주행거리'], ['odometerDate', '주행거리 기준일'], ['nickname', '차량 별명'],
] as const
const HABIT_CALC_FIELDS = [['commuteOneWayKm', '출퇴근 편도 거리'], ['commuteDaysPerWeek', '주당 출근 일수'], ['weekendTotalKm', '주말 이틀 주행거리']] as const

export interface ErrorTarget { id: string; label: string }

/**
 * 오류가 어느 입력칸에 보이는지 화면 순서로.
 * - 차종 오류는 제조사 → 모델(또는 모델명) 중 지금 비어 있는 칸에 붙는다 (StepVehicle 과 같은 규칙)
 * - 2단계의 "일 평균" 오류 하나는 입력칸으로 풀어 준다: 비어 있는 칸들, 모두 채워졌는데 범위를 벗어나면 첫 칸
 * - 3단계의 records.N.* 는 N 번째로 제출한 기록의 칸(`ENGINE_OIL-month` …)
 */
export function errorTargets(errors: FieldErrors, s: WizardState, recordCodes: readonly RecordCode[] = []): ErrorTarget[] {
  const ids = new Set<string>()
  if (errors.vehicleModelId) ids.add(!s.maker ? 'maker' : s.maker === OTHER_MAKER ? 'customModelName' : 'vehicleModelId')
  for (const [id] of STEP1_FIELDS) if (id !== 'maker' && id !== 'vehicleModelId' && errors[id]) ids.add(id)

  if (errors.dailyKm) {
    const cols = s.habitMode === 'calc' ? HABIT_CALC_FIELDS.map(([id]) => id as string) : ['directKm']
    const empty = cols.filter((id) => !isFieldFilled(s, id))
    for (const id of empty.length ? empty : cols.slice(0, 1)) ids.add(id)
  }

  const submitted = recordCodes.filter((c) => s.records[c].mode === 'input')
  for (const key of Object.keys(errors)) {
    const m = /^records\.(\d+)\.(\w+)$/.exec(key)
    const code = m && submitted[Number(m[1])]
    if (code) ids.add(`${code}-${m[2] === 'km' ? 'km' : 'month'}`) // itemCode 오류도 교체 월 칸에 보인다 (StepRecords)
  }

  const ordered: ErrorTarget[] = [
    ...STEP1_FIELDS.map(([id, label]) => ({ id: id as string, label: label as string })),
    ...HABIT_CALC_FIELDS.map(([id, label]) => ({ id: id as string, label: label as string })),
    { id: 'directKm', label: '주행거리' },
    ...recordCodes.flatMap((c) => [{ id: `${c}-month`, label: `${RECORD_LABELS[c]} 교체 월` }, { id: `${c}-km`, label: `${RECORD_LABELS[c]} 교체 당시 주행거리` }]),
  ]
  return ordered.filter((t) => ids.has(t.id))
}

/** 그 입력칸에 값이 들어 있는지. 제조사를 바꾸면 연식 · 연료가 비워져 오류만 지워지므로, "고쳤다"는 값이 채워진 칸만 */
export function isFieldFilled(s: WizardState, id: string): boolean {
  const rec = /^([A-Z_0-9]+)-(month|km)$/.exec(id)
  if (rec) return Boolean((s.records as Record<string, { month: string; km: string } | undefined>)[rec[1]]?.[rec[2] as 'month' | 'km']?.trim())
  const v = (s as unknown as Record<string, unknown>)[id]
  return typeof v === 'string' && v.trim() !== ''
}

/** 단계를 넘기기 전 검사: 같은 검증 규칙(parseOnboarding)을 돌려 그 단계 칸의 오류만 */
export function stepErrors(s: WizardState, recordCodes: readonly RecordCode[], today: IsoDate, step: 1 | 2 | 3): FieldErrors {
  const r = parseOnboarding(toInput(s, recordCodes), today)
  if (r.ok) return {}
  return Object.fromEntries(Object.entries(r.fieldErrors).filter(([k]) => stepOfField(k) === step))
}
