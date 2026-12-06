// 정비 완료 기록 · 계기판 실측 입력 검증 (설계 4.1 사 · 12장). 화면과 서버가 같은 규칙을 쓴다
import { z } from 'zod'
import { addMonths } from '../domain/dates'
import type { IsoDate } from '../domain/types'
import { isRealDate, kmField, optionalText, parseWith, pastDate } from '../validation/fields'

/** 제품 정보(엔진오일 · 점도 · 오일필터)를 적는 항목 */
export const OIL_ITEM = 'ENGINE_OIL'

/** 기록 표에 보일 제품 정보 한 줄 ('모빌1 0W-40 · 필터 보쉬'), 없으면 null */
export function oilLabel(r: { oilProduct: string | null; oilViscosity: string | null; filterProduct: string | null }): string | null {
  const oil = [r.oilProduct, r.oilViscosity].filter(Boolean).join(' ')
  return [oil, r.filterProduct && `필터 ${r.filterProduct}`].filter(Boolean).join(' · ') || null
}

/** 정비 날짜는 예정된 정비도 적을 수 있게 1년 뒤까지 고를 수 있다 */
export const recordMaxDate = (today: IsoDate) => addMonths(today, 12)

export const recordSchema = (today: IsoDate) =>
  z.object({
    date: z.string().refine(isRealDate, '날짜를 다시 확인해 주세요').refine((d) => d <= recordMaxDate(today), '정비 날짜는 1년 뒤까지 고를 수 있어요'),
    km: kmField('계기판 주행거리를 입력해 주세요'),
    cost: z.number({ error: '비용은 숫자로 입력해 주세요' }).int('비용은 원 단위 숫자로 입력해 주세요').min(0, '비용은 0 이상이어야 해요').max(100_000_000, '비용을 다시 확인해 주세요').nullable(),
    memo: optionalText(500, '메모는 500자까지 쓸 수 있어요'),
    // 엔진오일 제품 정보. 다른 항목 창은 보내지 않아 null
    oilProduct: optionalText(100, '엔진오일 제품은 100자까지 쓸 수 있어요').default(null),
    oilViscosity: optionalText(20, '점도는 20자까지 쓸 수 있어요').default(null),
    filterProduct: optionalText(100, '오일필터 제품은 100자까지 쓸 수 있어요').default(null),
  })

export const readingSchema = (today: IsoDate) =>
  z.object({
    date: pastDate(today, '날짜는 오늘 이후일 수 없어요'),
    km: kmField('계기판 주행거리를 입력해 주세요'),
  })

export const parseRecord = (input: unknown, today: IsoDate) => parseWith(recordSchema(today), input)
export const parseReading = (input: unknown, today: IsoDate) => parseWith(readingSchema(today), input)
