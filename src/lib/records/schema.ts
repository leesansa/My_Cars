// 정비 완료 기록 · 계기판 실측 입력 검증 (설계 4.1 사 · 12장). 화면과 서버가 같은 규칙을 쓴다
import { z } from 'zod'
import type { IsoDate } from '../domain/types'
import { kmField, optionalText, parseWith, pastDate } from '../validation/fields'

export const recordSchema = (today: IsoDate) =>
  z.object({
    date: pastDate(today, '정비 날짜는 오늘 이후일 수 없어요'),
    km: kmField('계기판 주행거리를 입력해 주세요'),
    cost: z.number({ error: '비용은 숫자로 입력해 주세요' }).int('비용은 원 단위 숫자로 입력해 주세요').min(0, '비용은 0 이상이어야 해요').max(100_000_000, '비용을 다시 확인해 주세요').nullable(),
    memo: optionalText(500, '메모는 500자까지 쓸 수 있어요'),
  })

export const readingSchema = (today: IsoDate) =>
  z.object({
    date: pastDate(today, '날짜는 오늘 이후일 수 없어요'),
    km: kmField('계기판 주행거리를 입력해 주세요'),
  })

export type RecordInput = z.infer<ReturnType<typeof recordSchema>>
export type ReadingInput = z.infer<ReturnType<typeof readingSchema>>

export const parseRecord = (input: unknown, today: IsoDate) => parseWith(recordSchema(today), input)
export const parseReading = (input: unknown, today: IsoDate) => parseWith(readingSchema(today), input)
