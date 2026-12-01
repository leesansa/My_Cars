// 여러 입력 폼이 같이 쓰는 검증 칸 (설계 12장). 문구는 화면에 그대로 보이므로 한국어
import { z } from 'zod'
import { addDays } from '../domain/dates'
import type { IsoDate } from '../domain/types'

export type FieldErrors = Record<string, string>

const MAX_KM = 2_000_000

/** 'YYYY-MM-DD' 이고 실제로 있는 날짜인지 (2026-02-30 거부) */
export const isRealDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && addDays(s, 0) === s

/** 실제 날짜이고 오늘 이후가 아님 */
export const pastDate = (today: IsoDate, futureMessage: string) =>
  z.string().refine(isRealDate, '날짜를 다시 확인해 주세요').refine((d) => d <= today, futureMessage)

/** 0 ~ 2,000,000 정수 km */
export const kmField = (requiredMessage: string) =>
  z.number({ error: requiredMessage }).int('주행거리는 숫자로 입력해 주세요').min(0, '주행거리는 0 이상이어야 해요').max(MAX_KM, '주행거리를 다시 확인해 주세요')

/** 앞뒤 공백을 지우고, 비면 null */
export const optionalText = (max: number, message: string) =>
  z.string().trim().max(max, message).nullable().transform((s) => (s ? s : null))

/** zod 오류 → 경로('records.0.km')별 첫 문구 */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {}
  for (const issue of error.issues) out[issue.path.join('.') || '_'] ??= issue.message
  return out
}

export type Parsed<T> = { ok: true; data: T } | { ok: false; fieldErrors: FieldErrors }

export function parseWith<T>(schema: z.ZodType<T>, input: unknown): Parsed<T> {
  const r = schema.safeParse(input)
  return r.success ? { ok: true, data: r.data } : { ok: false, fieldErrors: toFieldErrors(r.error) }
}
