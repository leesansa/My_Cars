// 정비 규칙 엔진 (설계 기능 마, 7.2 ~ 7.4). 입력: 차량 · 규칙 · 오늘 → 출력: 항목별 결과
import { addDays, addMonths, daysBetween } from './dates'
import { estimateOdometer, isLaterReading, isValidDailyKm } from './odometer'
import type { FuelType, IsoDate, ItemResult, ItemStatus, RecordEntry, Rule, VehicleInput } from './types'

const SEVERITY: Record<ItemStatus, number> = { UNKNOWN: 0, OK: 1, DUE_SOON: 2, OVERDUE: 3 }

/** 이 연료 · 차종에 적용할 규칙. 항목마다 차종 지정 행이 일반 행보다 우선 (순서는 항목이 처음 나온 자리) */
export function applicableRules(rules: Rule[], fuel: FuelType, vehicleModelId: string | null): Rule[] {
  const byItem = new Map<string, Rule>()
  for (const r of rules) {
    if (r.fuelType !== fuel) continue
    if (r.vehicleModelId === null) {
      if (!byItem.has(r.itemCode)) byItem.set(r.itemCode, r)
    } else if (r.vehicleModelId === vehicleModelId) {
      byItem.set(r.itemCode, r)
    }
  }
  return [...byItem.values()]
}

export function evaluateVehicle(input: VehicleInput, rules: Rule[], today: IsoDate): ItemResult[] {
  if (!isValidDailyKm(input.dailyKm)) throw new Error(`일 평균 주행거리가 올바르지 않습니다: ${input.dailyKm}`)
  const est = estimateOdometer(input.readings, input.dailyKm, today)
  const latestByItem = new Map<string, RecordEntry>()
  for (const record of input.records) {
    const current = latestByItem.get(record.itemCode)
    if (!current || isLaterReading(record, current)) latestByItem.set(record.itemCode, record)
  }
  return applicableRules(rules, input.fuelType, input.vehicleModelId).map((rule) => {
    const latest = latestByItem.get(rule.itemCode) ?? null
    return evaluateItem(rule, latest, est, input, today)
  })
}

function evaluateItem(rule: Rule, latest: RecordEntry | null, est: number, input: VehicleInput, today: IsoDate): ItemResult {
  const { intervalKm, intervalMonths } = rule
  let basis: ItemResult['basis']
  let cycleKey: string
  let lastDoneKm: number | null
  let lastDoneDate: IsoDate | null

  if (latest) {
    basis = 'RECORD'
    cycleKey = latest.id
    lastDoneKm = latest.km
    lastDoneDate = latest.date
  } else if (intervalKm !== null) {
    // 7.3: 연식 1월 1일 · 0km 출고로 보고, 그 뒤 주기마다 교체했다고 가정
    basis = 'GUESS'
    const n = Math.floor(est / intervalKm)
    cycleKey = `guess-${n}`
    lastDoneKm = n * intervalKm
    lastDoneDate = intervalMonths === null ? null : lastPeriodStart(`${input.modelYear}-01-01`, intervalMonths, today)
  } else {
    // 기간 주기만 있고 기록이 없으면 모든 같은 연식 차가 같은 날이 되어 의미가 없다 → 정보 없음
    return {
      itemCode: rule.itemCode, status: 'UNKNOWN', basis: 'NONE', cycleKey: null,
      lastDoneKm: null, lastDoneDate: null, nextDueKm: null, nextDueDate: null,
      remainingKm: null, remainingDays: null, expectedDate: null, expectedBy: null, progress: 0,
    }
  }

  const nextDueKm = intervalKm !== null && lastDoneKm !== null ? lastDoneKm + intervalKm : null
  const nextDueDate = intervalMonths !== null && lastDoneDate !== null ? addMonths(lastDoneDate, intervalMonths) : null
  const remainingKm = nextDueKm === null ? null : nextDueKm - est
  const remainingDays = nextDueDate === null ? null : daysBetween(today, nextDueDate)

  let status: ItemStatus = 'OK'
  if (remainingKm !== null && intervalKm !== null) {
    const soon = Math.max(Math.round(intervalKm * 0.1), 500)
    status = worse(status, remainingKm <= 0 ? 'OVERDUE' : remainingKm <= soon ? 'DUE_SOON' : 'OK')
  }
  if (remainingDays !== null) {
    status = worse(status, remainingDays <= 0 ? 'OVERDUE' : remainingDays <= 30 ? 'DUE_SOON' : 'OK')
  }

  // 7.4: 거리 기준일과 기간 기준일 중 빠른 날
  const byDistance = remainingKm === null ? null : addDays(today, Math.ceil(remainingKm / input.dailyKm))
  let expectedDate: IsoDate | null = null
  let expectedBy: ItemResult['expectedBy'] = null
  if (byDistance !== null && (nextDueDate === null || byDistance <= nextDueDate)) {
    expectedDate = byDistance
    expectedBy = 'DISTANCE'
  } else if (nextDueDate !== null) {
    expectedDate = nextDueDate
    expectedBy = 'PERIOD'
  }

  const progresses: number[] = []
  if (intervalKm !== null && lastDoneKm !== null) progresses.push((est - lastDoneKm) / intervalKm)
  if (lastDoneDate !== null && nextDueDate !== null) {
    progresses.push(daysBetween(lastDoneDate, today) / daysBetween(lastDoneDate, nextDueDate))
  }

  return {
    itemCode: rule.itemCode, status, basis, cycleKey, lastDoneKm, lastDoneDate, nextDueKm, nextDueDate,
    remainingKm, remainingDays, expectedDate, expectedBy, progress: Math.max(0, ...progresses),
  }
}

function worse(a: ItemStatus, b: ItemStatus): ItemStatus {
  return SEVERITY[b] > SEVERITY[a] ? b : a
}

/** start 에서 months 배수만큼 지난 날 중 today 이하인 마지막 날 (start 가 미래면 start) */
function lastPeriodStart(start: IsoDate, months: number, today: IsoDate): IsoDate {
  let k = 0
  while (addMonths(start, (k + 1) * months) <= today) k++
  return addMonths(start, k * months)
}
