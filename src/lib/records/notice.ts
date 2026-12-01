// 정비 완료가 실측도 만들지 고르는 규칙. 서버(저장)와 화면(입력 창 미리보기)이 같은 함수를 쓴다
import { checkNewReading, latestReading } from '../domain/odometer'
import type { IsoDate, Reading } from '../domain/types'
import { formatMonthDay } from '../format'

/** 최근 실측일 이후이고 실측 순서에 맞을 때만 (Figma 10:861: 이전 날짜면 기록만 저장, 추정은 기존 실측 기준 유지) */
export function savesReading(readings: Reading[], next: { date: IsoDate; km: number }): boolean {
  const latest = latestReading(readings)
  return (!latest || next.date >= latest.date) && checkNewReading(readings, next) === 'OK'
}

/** 정비 완료 창의 안내 문구 (Figma 10:508 · 10:861) */
export function recordNotice(readings: Reading[], next: { date: IsoDate; km: number }): { title: string; body: string } {
  if (savesReading(readings, next)) return { title: '다음 교체 시기를 다시 계산해요', body: '입력한 주행거리는 새 계기판 실측값으로도 저장돼요.' }
  const latest = latestReading(readings)
  const body = latest && next.date < latest.date
    ? `최근 실측일(${formatMonthDay(latest.date)})보다 이전 날짜예요. 현재 주행거리 추정값은 기존 실측을 기준으로 유지돼요.`
    : '앞뒤 계기판 실측과 맞지 않는 주행거리예요. 현재 주행거리 추정값은 기존 실측을 기준으로 유지돼요.'
  return { title: '정비 기록만 저장돼요', body }
}
