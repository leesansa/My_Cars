// 정비 항목 · 규칙 · 계절 점검 시드 (설계 6.2 · 6.3 표 그대로, 일반 참고값 초안). 계획 3 에서 이 상수로 DB 시드를 넣는다
import { FUEL_TYPES, type FuelType, type Rule } from '../../../lib/domain/types'

export interface MaintenanceItemSeed {
  code: string
  name: string
  description: string
  mapKeyword: string | null
  shopKeyword: string | null
  sortOrder: number
}

export interface SeasonalItemSeed {
  id: string
  season: 'SPRING' | 'SUMMER' | 'FALL' | 'WINTER'
  label: string
  excludedFuelTypes: FuelType[]
  sortOrder: number
}

const ICE: FuelType[] = ['GASOLINE', 'DIESEL', 'LPG', 'HYBRID'] // 엔진이 있는 차
const ALL = FUEL_TYPES

export const MAINTENANCE_ITEMS: MaintenanceItemSeed[] = [
  { code: 'ENGINE_OIL', name: '엔진오일·오일필터', description: '엔진 내부를 윤활하는 오일로, 오래 쓰면 점도가 떨어져 엔진 마모가 커지므로 필터와 함께 교체합니다.', mapKeyword: '정비소', shopKeyword: '엔진오일', sortOrder: 1 },
  { code: 'AC_FILTER', name: '에어컨(실내) 필터', description: '실내로 들어오는 공기의 먼지를 거르는 필터로, 막히면 냄새가 나고 바람이 약해지므로 교체합니다.', mapKeyword: null, shopKeyword: '에어컨필터', sortOrder: 2 },
  { code: 'AIR_CLEANER', name: '에어클리너(엔진 흡기) 필터', description: '엔진으로 들어가는 공기를 거르는 필터로, 막히면 연비와 출력이 떨어지므로 교체합니다.', mapKeyword: '정비소', shopKeyword: '에어클리너 필터', sortOrder: 3 },
  { code: 'TIRE_ROTATION', name: '타이어 위치 교환', description: '앞뒤 타이어의 위치를 바꿔 한쪽만 닳지 않게 해 타이어 수명을 늘립니다.', mapKeyword: '타이어', shopKeyword: null, sortOrder: 4 },
  { code: 'TIRE_REPLACE', name: '타이어 교체', description: '타이어는 닳거나 오래되면 제동 거리가 길어지고 빗길에 미끄러지기 쉬워 교체합니다.', mapKeyword: '타이어', shopKeyword: '타이어', sortOrder: 5 },
  { code: 'BRAKE_PAD', name: '브레이크 패드 점검', description: '바퀴를 멈추게 하는 마찰재로, 닳으면 제동력이 떨어지므로 두께를 점검하고 교체합니다.', mapKeyword: '정비소', shopKeyword: '브레이크패드', sortOrder: 6 },
  { code: 'BRAKE_FLUID', name: '브레이크액', description: '페달의 힘을 바퀴로 전하는 액체로, 수분을 머금으면 제동 성능이 떨어지므로 교체합니다.', mapKeyword: '정비소', shopKeyword: null, sortOrder: 7 },
  { code: 'COOLANT', name: '냉각수(부동액)', description: '엔진의 열을 식히고 겨울철 얼지 않게 하는 액체로, 성능이 떨어지면 과열이나 동결이 생기므로 교체합니다.', mapKeyword: '정비소', shopKeyword: '부동액', sortOrder: 8 },
  { code: 'BATTERY_12V', name: '12V 배터리 점검·교체', description: '시동과 전장품에 전기를 대는 배터리로, 오래되면 겨울철 방전되기 쉬워 점검하고 교체합니다.', mapKeyword: '정비소', shopKeyword: '자동차 배터리', sortOrder: 9 },
  { code: 'WIPER', name: '와이퍼 블레이드', description: '앞유리의 빗물을 닦는 고무 날로, 굳으면 줄무늬가 생겨 시야를 가리므로 교체합니다.', mapKeyword: null, shopKeyword: '와이퍼', sortOrder: 10 },
  { code: 'SPARK_PLUG', name: '점화플러그', description: '연료에 불꽃을 튀겨 엔진을 돌리는 부품으로, 닳으면 시동 불량과 연비 저하가 생기므로 교체합니다.', mapKeyword: '정비소', shopKeyword: '점화플러그', sortOrder: 11 },
  { code: 'FUEL_FILTER', name: '연료필터', description: '연료 속 불순물과 수분을 거르는 필터로, 막히면 디젤 엔진의 출력이 떨어지므로 교체합니다.', mapKeyword: '정비소', shopKeyword: '연료필터', sortOrder: 12 },
  { code: 'ATF', name: '자동변속기 오일', description: '변속기를 윤활하고 동력을 전하는 오일로, 열화되면 변속 충격이 생기므로 교체합니다.', mapKeyword: '정비소', shopKeyword: null, sortOrder: 13 },
  { code: 'REDUCER_OIL', name: '감속기 오일', description: '전기차 모터의 회전을 줄여 바퀴로 전하는 감속기를 윤활하는 오일로, 열화되면 소음과 마모가 생기므로 교체합니다.', mapKeyword: '정비소', shopKeyword: null, sortOrder: 14 },
  { code: 'EV_COOLANT', name: '전기차 배터리 냉각수', description: '구동 배터리의 온도를 맞추는 냉각수로, 성능이 떨어지면 배터리 수명과 충전 속도에 영향을 주므로 교체합니다.', mapKeyword: '정비소', shopKeyword: null, sortOrder: 15 },
]

/** 연료별 행 만들기. except 의 연료는 그 값으로 덮어쓴다 */
function rows(itemCode: string, fuels: readonly FuelType[], intervalKm: number | null, intervalMonths: number | null,
  except: Partial<Record<FuelType, { intervalKm: number | null; intervalMonths: number | null }>> = {}): Rule[] {
  return fuels.map((fuelType) => ({ itemCode, fuelType, vehicleModelId: null, intervalKm, intervalMonths, ...except[fuelType] }))
}

export const MAINTENANCE_RULES: Rule[] = [
  ...rows('ENGINE_OIL', ICE, 10000, 12),
  ...rows('AC_FILTER', ALL, 10000, 6),
  ...rows('AIR_CLEANER', ICE, 20000, 24),
  ...rows('TIRE_ROTATION', ALL, 10000, null),
  ...rows('TIRE_REPLACE', ALL, 50000, 60, { EV: { intervalKm: 40000, intervalMonths: 60 } }),
  ...rows('BRAKE_PAD', ALL, 20000, null, { EV: { intervalKm: 30000, intervalMonths: null }, HYBRID: { intervalKm: 30000, intervalMonths: null } }),
  ...rows('BRAKE_FLUID', ALL, 40000, 24),
  ...rows('COOLANT', ICE, 40000, 24),
  ...rows('BATTERY_12V', ALL, null, 36),
  ...rows('WIPER', ALL, null, 12),
  ...rows('SPARK_PLUG', ['GASOLINE', 'LPG', 'HYBRID'], 100000, null),
  ...rows('FUEL_FILTER', ['DIESEL'], 30000, null),
  ...rows('ATF', ICE, 100000, null),
  ...rows('REDUCER_OIL', ['EV'], 120000, null),
  ...rows('EV_COOLANT', ['EV'], 200000, 120),
]

export const SEASONAL_ITEMS: SeasonalItemSeed[] = [
  { id: 'SPRING_AC_FILTER', season: 'SPRING', label: '황사 대비 에어컨 필터 점검', excludedFuelTypes: [], sortOrder: 1 },
  { id: 'SPRING_UNDERBODY_WASH', season: 'SPRING', label: '하부 세차(염화칼슘 제거)', excludedFuelTypes: [], sortOrder: 2 },
  { id: 'SPRING_WIPER', season: 'SPRING', label: '와이퍼 점검', excludedFuelTypes: [], sortOrder: 3 },
  { id: 'SUMMER_AC', season: 'SUMMER', label: '에어컨 작동·냉매 점검', excludedFuelTypes: [], sortOrder: 1 },
  { id: 'SUMMER_COOLANT', season: 'SUMMER', label: '냉각수 점검', excludedFuelTypes: ['EV'], sortOrder: 2 },
  { id: 'SUMMER_TIRE_PRESSURE', season: 'SUMMER', label: '타이어 공기압(고온)', excludedFuelTypes: [], sortOrder: 3 },
  { id: 'SUMMER_WIPER_FILM', season: 'SUMMER', label: '장마철 와이퍼·유막 제거', excludedFuelTypes: [], sortOrder: 4 },
  { id: 'FALL_HEATER', season: 'FALL', label: '히터 작동 점검', excludedFuelTypes: [], sortOrder: 1 },
  { id: 'FALL_LIGHTS', season: 'FALL', label: '등화류 점검', excludedFuelTypes: [], sortOrder: 2 },
  { id: 'FALL_TIRE_WEAR', season: 'FALL', label: '타이어 마모 점검', excludedFuelTypes: [], sortOrder: 3 },
  { id: 'WINTER_BATTERY', season: 'WINTER', label: '배터리 점검', excludedFuelTypes: [], sortOrder: 1 },
  { id: 'WINTER_ANTIFREEZE', season: 'WINTER', label: '부동액 농도', excludedFuelTypes: ['EV'], sortOrder: 2 },
  { id: 'WINTER_WASHER', season: 'WINTER', label: '겨울용 워셔액', excludedFuelTypes: [], sortOrder: 3 },
  { id: 'WINTER_TIRE_CHAIN', season: 'WINTER', label: '타이어 공기압(저온)·스노우체인', excludedFuelTypes: [], sortOrder: 4 },
]
