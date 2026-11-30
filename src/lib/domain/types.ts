// 도메인 공통 타입. DB · 네트워크 · 현재 시각에 의존하지 않는다 (schema.ts 도 FUEL_TYPES 를 여기서 가져간다)

/** KST 기준 날짜 `YYYY-MM-DD` */
export type IsoDate = string

export const FUEL_TYPES = ['GASOLINE', 'DIESEL', 'LPG', 'HYBRID', 'EV'] as const
export type FuelType = (typeof FUEL_TYPES)[number]

/** 계기판 실측 */
export interface Reading { id: string; date: IsoDate; km: number }

/** 정비 기록 */
export interface RecordEntry { id: string; itemCode: string; date: IsoDate; km: number }

/** 정비 규칙 한 행 (연료 타입별, 차종 지정 행은 vehicleModelId 가 있음) */
export interface Rule {
  itemCode: string
  fuelType: FuelType
  vehicleModelId: string | null
  intervalKm: number | null
  intervalMonths: number | null
}

export type ItemStatus = 'OK' | 'DUE_SOON' | 'OVERDUE' | 'UNKNOWN'

export interface VehicleInput {
  modelYear: number
  fuelType: FuelType
  vehicleModelId: string | null
  dailyKm: number
  readings: Reading[]
  records: RecordEntry[]
}

export interface ItemResult {
  itemCode: string
  status: ItemStatus
  basis: 'RECORD' | 'GUESS' | 'NONE'
  /** 기록 id, "guess-{n}", UNKNOWN 이면 null — 알림 중복 방지 키에 쓴다 */
  cycleKey: string | null
  lastDoneKm: number | null
  lastDoneDate: IsoDate | null
  nextDueKm: number | null
  nextDueDate: IsoDate | null
  remainingKm: number | null
  remainingDays: number | null
  expectedDate: IsoDate | null
  expectedBy: 'DISTANCE' | 'PERIOD' | null
  /** 0 이상, 1 = 주기 도달 (화면은 min(1, x) 로 표시) */
  progress: number
}
