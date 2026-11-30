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
}

export interface DashboardData {
  today: IsoDate
  vehicle: { title: string; subtitle: string; estimatedKm: number; lastReadingDate: IsoDate; dailyKm: number; monthlyKm: number }
  /** 교체 필요 먼저, 그다음 곧 교체 */
  attention: ItemView[]
  /** 상태(교체 필요 > 곧 교체 > 양호 > 정보 없음) → 항목 순서 */
  items: ItemView[]
}
