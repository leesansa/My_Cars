import { describe, expect, it } from 'vitest'
import type { ItemResult } from '@/lib/domain/types'
import { bundlePush, itemMessage, seasonalMessage } from '../message'

const TODAY = '2026-11-26'
const base: ItemResult = {
  itemCode: 'ENGINE_OIL', status: 'DUE_SOON', basis: 'RECORD', cycleKey: 'r1', lastDoneKm: 33300, lastDoneDate: '2025-12-01',
  nextDueKm: 43300, nextDueDate: '2026-12-01', remainingKm: 500, remainingDays: 5, expectedDate: '2026-12-01', expectedBy: 'PERIOD', progress: 0.95,
}

describe('알림 문구 (설계 10.4, Figma 16:90)', () => {
  it('곧 교체', () => {
    expect(itemMessage('엔진오일', base, TODAY)).toEqual({
      title: '엔진오일 교체 시기가 다가와요', body: '12/1 교체 예정이에요.', url: '/maintenance/ENGINE_OIL',
    })
  })

  it('곧 교체 · 기록 없어 추정', () => {
    expect(itemMessage('냉각수', { ...base, itemCode: 'COOLANT', basis: 'GUESS' }, TODAY)).toEqual({
      title: '냉각수 교체 시기가 다가왔을 수 있어요', body: '최근 교체 기록이 없어 일반 주기를 기준으로 추정했어요.', url: '/maintenance/COOLANT',
    })
  })

  it('교체 필요: 기간 기준은 지난 개월 수, 거리 기준은 넘은 거리', () => {
    const over = { ...base, itemCode: 'BRAKE_FLUID', status: 'OVERDUE' as const, lastDoneDate: '2024-11-12' }
    expect(itemMessage('브레이크액', over, TODAY)).toMatchObject({ title: '브레이크액 교체 시기가 지났어요', body: '마지막 교체 후 24개월이 지났어요.' })
    expect(itemMessage('엔진오일', { ...base, status: 'OVERDUE', expectedBy: 'DISTANCE', remainingKm: -1250 }, TODAY).body)
      .toBe('교체 주기보다 약 1,250 km 더 달렸어요.')
  })

  it('계절 점검', () => {
    expect(seasonalMessage('WINTER', ['배터리 점검', '부동액 농도', '겨울용 워셔액', '스노우체인'])).toEqual({
      title: '겨울철 차량 점검 시즌이에요', body: '배터리 점검, 부동액 농도, 겨울용 워셔액을 확인해 보세요.', url: '/dashboard',
    })
  })

  it('여러 건은 한 번의 푸시로', () => {
    expect(bundlePush([{ title: 'a', body: 'b', url: '/x' }])).toEqual({ title: 'a', body: 'b', url: '/x' })
    expect(bundlePush([{ title: '엔진오일 교체 시기가 다가와요', body: '', url: '/x' }, { title: 'b', body: '', url: '/y' }, { title: 'c', body: '', url: '/z' }], ['엔진오일', 'b', 'c']))
      .toEqual({ title: '정비 알림 3건', body: '엔진오일 외 2건을 확인해 보세요.', url: '/notifications' })
  })
})
