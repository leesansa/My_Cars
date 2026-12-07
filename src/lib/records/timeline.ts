// 정비 · 실측 기록 타임라인 (Figma 13:90). 정비에 연결된 실측은 따로 나오지 않고 정비 항목의 "계기판 실측 연동" 배지로 한 번만
import { latestReading } from '../domain/odometer'
import type { IsoDate } from '../domain/types'
import { formatKm, formatMonthDay } from '../format'
import type { Timeline, TimelineEntry, TimelineFilter } from '@/types'
import { OIL_ITEM, oilLabel } from './schema'

export interface TimelineSource {
  readings: { id: string; date: IsoDate; km: number; source: 'ONBOARDING' | 'MANUAL' | 'MAINTENANCE' }[]
  records: { id: string; itemCode: string; itemName: string; date: IsoDate; km: number; cost: number | null; memo: string | null; oilProduct: string | null; oilViscosity: string | null; filterProduct: string | null; source: 'ONBOARDING' | 'MANUAL'; odometerReadingId: string | null }[]
}

const monthOf = (date: IsoDate) => `${date.slice(0, 4)}년 ${Number(date.slice(5, 7))}월`

export function buildTimeline(src: TimelineSource, filter: TimelineFilter): Omit<Timeline, 'vehicleTitle' | 'vehicleSubtitle'> {
  const linked = new Set(src.records.map((r) => r.odometerReadingId).filter(Boolean))
  const readingById = new Map(src.readings.map((r) => [r.id, r]))

  const maintenance: TimelineEntry[] = src.records
    .filter((r) => filter !== 'odometer' || r.odometerReadingId)
    .map((r) => {
      const reading = r.odometerReadingId ? readingById.get(r.odometerReadingId) : undefined
      return {
        id: r.id,
        kind: 'maintenance',
        // 온보딩 기록은 월 단위 근사값이라 날짜 대신 월만
        day: r.source === 'ONBOARDING' ? `${Number(r.date.slice(5, 7))}월` : formatMonthDay(r.date),
        title: `${r.itemName} 교체`,
        badge: r.odometerReadingId ? '계기판 실측 연동' : r.source === 'ONBOARDING' ? '차량 등록 시 입력한 월 단위 기록' : '과거 정비 기록',
        km: `${formatKm(r.km)} km`,
        cost: r.cost === null ? null : `${formatKm(r.cost)}원`,
        record: { date: r.date, km: r.km, cost: r.cost, memo: r.memo, oilProduct: r.oilProduct, oilViscosity: r.oilViscosity, filterProduct: r.filterProduct },
        oil: r.itemCode === OIL_ITEM,
        oilInfo: oilLabel(r),
        linkedReading: reading ? `${formatMonthDay(reading.date)} · ${formatKm(reading.km)} km` : null,
      }
    })
  const odometer: TimelineEntry[] = src.readings
    .filter((r) => filter !== 'maintenance' && !linked.has(r.id))
    .map((r) => ({
      id: r.id, kind: 'odometer', day: formatMonthDay(r.date), title: '계기판 주행거리 입력', badge: '직접 입력',
      km: `${formatKm(r.km)} km`, cost: null, record: null, oil: false, oilInfo: null, linkedReading: null,
    }))

  const dateOf = (e: TimelineEntry) => (e.kind === 'maintenance' ? e.record!.date : readingById.get(e.id)!.date)
  // 최신순, 같은 날은 정비 먼저
  const entries = [...maintenance, ...odometer].sort((a, b) => dateOf(b).localeCompare(dateOf(a)) || (a.kind === b.kind ? 0 : a.kind === 'maintenance' ? -1 : 1))

  const groups: Timeline['groups'] = []
  for (const e of entries) {
    const month = monthOf(dateOf(e))
    if (groups.at(-1)?.month !== month) groups.push({ month, entries: [] })
    groups.at(-1)!.entries.push(e)
  }

  const latest = latestReading(src.readings)
  return {
    latestReading: latest
      ? { km: `${formatKm(latest.km)} km`, note: `${formatMonthDay(latest.date)} · ${latest.source === 'MAINTENANCE' ? '정비 기록에서 반영' : '직접 입력'}` }
      : { km: '—', note: '' },
    count: entries.length,
    groups,
    readings: src.readings.map(({ id, date, km }) => ({ id, date, km })),
  }
}
