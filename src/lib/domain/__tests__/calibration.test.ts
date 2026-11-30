import { describe, expect, it } from 'vitest'
import { calibrationSuggestion } from '../calibration'

const r = (id: string, date: string, km: number) => ({ id, date, km })

describe('calibrationSuggestion (설계 7.6)', () => {
  it('설정 31, 실제 (42532−42000)/14 = 38 → 차이 22.6% → 제안', () => {
    expect(calibrationSuggestion([r('a', '2026-11-01', 42000), r('b', '2026-11-15', 42532)], 31, null))
      .toEqual({ actualDailyKm: 38, fromReadingId: 'a', toReadingId: 'b' })
  })
  it('배열 순서가 거꾸로여도 같다', () => {
    expect(calibrationSuggestion([r('b', '2026-11-15', 42532), r('a', '2026-11-01', 42000)], 31, null)?.fromReadingId).toBe('a')
  })
  it('두 실측 사이가 14일 미만이면 없음', () => {
    expect(calibrationSuggestion([r('a', '2026-11-01', 42000), r('b', '2026-11-14', 42500)], 31, null)).toBeNull()
  })
  it('차이가 20% 미만이면 없음 (35.7 → 36, 16%)', () => {
    expect(calibrationSuggestion([r('a', '2026-11-01', 42000), r('b', '2026-11-15', 42500)], 31, null)).toBeNull()
  })
  it('적게 타는 쪽으로 20% 이상 차이도 제안', () => {
    expect(calibrationSuggestion([r('a', '2026-11-01', 42000), r('b', '2026-11-15', 42300)], 31, null)?.actualDailyKm).toBe(21)
  })
  it('최신 실측에서 "그대로 두기"를 눌렀으면 없음', () => {
    expect(calibrationSuggestion([r('a', '2026-11-01', 42000), r('b', '2026-11-15', 42532)], 31, 'b')).toBeNull()
  })
  it('예전 실측에서 "그대로 두기"를 눌렀고 새 실측이 생기면 다시 제안', () => {
    expect(calibrationSuggestion([r('a', '2026-11-01', 42000), r('b', '2026-11-15', 42532)], 31, 'a')).not.toBeNull()
  })
  it('실측이 1개뿐이거나 없으면 없음', () => {
    expect(calibrationSuggestion([r('a', '2026-11-01', 42000)], 31, null)).toBeNull()
    expect(calibrationSuggestion([], 31, null)).toBeNull()
  })
  it('180일보다 오래된 실측은 기준에서 제외 (old 무시, mid → new)', () => {
    const rs = [r('old', '2026-01-01', 30000), r('mid', '2026-06-01', 36000), r('new', '2026-11-01', 42000)]
    expect(calibrationSuggestion(rs, 20, null)?.fromReadingId).toBe('mid')
  })
  it('정확히 180일 전 실측은 기준이 된다', () => {
    const rs = [r('edge', '2026-05-05', 36000), r('new', '2026-11-01', 42000)]
    expect(calibrationSuggestion(rs, 20, null)?.fromReadingId).toBe('edge')
  })
})
