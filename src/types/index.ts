// 화면과 서버가 같이 쓰는 타입 (클라이언트 컴포넌트가 src/server 를 import 하지 않게 여기 둔다)
import type { FuelType, IsoDate, ItemStatus } from '@/lib/domain/types'

export interface VehicleModelOption {
  id: string
  maker: string
  name: string
  generation: string | null
  yearFrom: number
  yearTo: number | null
  fuelTypes: FuelType[]
}

/** 대시보드의 정비 항목 한 줄 (설계 기능 바). 문구는 서버에서 만들어 화면은 그대로 보여 준다 */
export interface ItemView {
  itemCode: string
  name: string
  status: ItemStatus
  statusLabel: string
  /** 정비 기록이 없어 추정 기준으로 계산함 → "기록 없음 · 추정 기준" 배지 */
  guessed: boolean
  /** 목록용: '약 525km 남음' | '기간 초과 · 24개월 경과' | '마지막 교체 시기를 알려주세요' */
  summary: string
  /** 경고 카드용: '약 525km 남음 · 12/1 예상' */
  attentionSummary: string
  /** 반올림한 %. 막대는 min(100, x). 정보 없음이면 null */
  progressPercent: number | null
  /** '12/1' | '2027/03' | '—' */
  expectedLabel: string
  expectedByLabel: '거리 기준' | '기간 기준' | null
  /** 상세 화면 주소 */
  href: string
}

export interface DashboardData {
  today: IsoDate
  vehicle: { title: string; subtitle: string; estimatedKm: number; lastReadingDate: IsoDate; dailyKm: number; monthlyKm: number }
  /** 교체 필요 먼저, 그다음 곧 교체 */
  attention: ItemView[]
  /** 상태(교체 필요 > 곧 교체 > 양호 > 정보 없음) → 항목 순서 */
  items: ItemView[]
  calibration: CalibrationView | null
  seasonal: SeasonalView
  /** 계기판 업데이트 창 미리보기용 */
  readings: { id: string; date: IsoDate; km: number }[]
}

/** 정비 기록 입력값 (창에서 수정할 때 원래 값) */
export interface RecordValue {
  date: IsoDate
  km: number
  cost: number | null
  memo: string | null
  /** 엔진오일 항목만: 오일 제품 · 점도(예: 0W-40) · 오일필터 제품 */
  oilProduct: string | null
  oilViscosity: string | null
  filterProduct: string | null
}

/** 대시보드 보정 제안 카드 (설계 기능 아) */
export interface CalibrationView {
  currentDailyKm: number
  suggestedDailyKm: number
}

/** 대시보드 계절 점검 카드 (설계 기능 자) */
export interface SeasonalView {
  title: string
  months: string
  items: { id: string; label: string; checked: boolean }[]
}

/** 정비 항목 상세 (설계 기능 사, Figma 10:90). 문구는 서버에서 만들어 화면은 그대로 보여 준다 */
export interface ItemDetail {
  itemCode: string
  name: string
  vehicleLabel: string
  description: string
  /** 지도 검색 키워드(정비소 · 타이어). 없으면 "근처 정비소 보기" 를 숨긴다 */
  mapKeyword: string | null
  /** 쇼핑 검색 키워드(엔진오일). 없으면 "최저가 보기" 를 숨긴다 */
  shopKeyword: string | null
  status: ItemStatus
  statusLabel: string
  guessed: boolean
  nextDueLabel: string
  nextDueBasis: string
  remainingDays: string
  remainingKm: string
  basis: { label: string; value: string }[]
  byPeriod: string | null
  byDistance: string | null
  records: { id: string; date: string; km: string; cost: string; memo: string; value: RecordValue }[]
  /** 정비 완료 창이 "실측도 저장되는지" 미리 보려고 넘긴다 (내 차의 실측) */
  readings: { id: string; date: IsoDate; km: number }[]
  latestReading: { date: IsoDate; km: number }
}

export type TimelineFilter = 'all' | 'maintenance' | 'odometer'

export interface TimelineEntry {
  id: string
  kind: 'maintenance' | 'odometer'
  day: string
  title: string
  badge: string | null
  km: string
  cost: string | null
  /** 정비 기록이면 수정 · 삭제에 쓸 원래 값, 실측이면 null */
  record: RecordValue | null
  /** 엔진오일 기록이면 수정 창에 제품 칸을 보인다 */
  oil: boolean
  /** 엔진오일 제품 정보 한 줄 ('모빌1 0W-40 · 필터 보쉬'), 없으면 null */
  oilInfo: string | null
  /** 정비 기록에 연결된 실측 ('11/27 · 43,100 km'), 삭제 확인 창에 보인다 */
  linkedReading: string | null
}

export interface Timeline {
  vehicleTitle: string
  vehicleSubtitle: string
  latestReading: { km: string; note: string }
  count: number
  groups: { month: string; entries: TimelineEntry[] }[]
  /** 계기판 업데이트 창 미리보기용 */
  readings: { id: string; date: IsoDate; km: number }[]
}

/** Server Action 결과: 칸 오류가 있으면 창에 남고, 없으면 닫으며 notice 를 화면 위에 알린다 */
export interface ActionResult {
  fieldErrors?: Record<string, string>
  notice?: string
}

/** 설정 화면 (Figma 18:90 의 내 차 · 계정 절) */
export interface SettingsView {
  vehicleLabel: string
  vehicleInfo: string
  dailyKm: string
  loginProvider: string
}

/** 알림함 한 줄 (Figma 16:90) */
export interface InboxItem {
  id: string
  kind: 'over' | 'soon' | 'season' | 'test'
  badge: string
  time: string
  title: string
  body: string
  linkLabel: string
  read: boolean
}

export interface Inbox {
  vehicleLabel: string
  unread: number
  total: number
  groups: { date: string; items: InboxItem[] }[]
}

/** 설정의 알림 · 구독 기기 절 (Figma 18:1214 · 18:893) */
export interface NotificationSettings {
  prefs: { dueSoon: boolean; overdue: boolean; seasonal: boolean; allOff: boolean }
  devices: { id: string; endpoint: string; label: string; registered: string; mobile: boolean }[]
}
