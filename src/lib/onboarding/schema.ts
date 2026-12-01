// 온보딩 입력 검증 (설계 12장). 화면(단계 이동 전)과 서버(저장 전)가 같은 규칙을 쓴다.
// 차종 · 연료 · 규칙처럼 DB 를 봐야 하는 조건은 서버(createVehicleFromOnboarding)가 따로 확인한다
import { z } from 'zod'
import type { IsoDate } from '../domain/types'
import { type FieldErrors, kmField, type Parsed, parseWith, pastDate } from '../validation/fields'
import { MODEL_CHOICE_CHECK, vehicleFields } from '../vehicles/schema'

export type { FieldErrors }

/** 온보딩 3단계에서 묻는 항목 (설계 5.3, Figma 3단계 순서) */
export const ONBOARDING_RECORD_ITEMS = ['ENGINE_OIL', 'TIRE_REPLACE', 'BRAKE_FLUID', 'BATTERY_12V'] as const

export function onboardingSchema(today: IsoDate) {
  const thisMonth = today.slice(0, 7)
  return z
    .object({
      ...vehicleFields(today),
      odometerKm: kmField('계기판 주행거리를 입력해 주세요'),
      odometerDate: pastDate(today, '기준일은 오늘 이후일 수 없어요'),
      records: z
        .array(
          z.object({
            itemCode: z.enum(ONBOARDING_RECORD_ITEMS, '기록할 수 없는 항목이에요'),
            month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, '교체 월을 골라 주세요').refine((m) => m <= thisMonth, '교체 월은 이번 달 이후일 수 없어요'),
            km: z.number({ error: '교체 당시 주행거리를 입력해 주세요' }).int('주행거리는 숫자로 입력해 주세요').min(0, '주행거리는 0 이상이어야 해요'),
          }),
        )
        .max(ONBOARDING_RECORD_ITEMS.length),
    })
    .refine(...MODEL_CHOICE_CHECK)
    .superRefine((v, ctx) => {
      const seen = new Set<string>()
      v.records.forEach((r, i) => {
        if (seen.has(r.itemCode)) ctx.addIssue({ code: 'custom', path: ['records', i, 'itemCode'], message: '같은 항목이 두 번 들어갔어요' })
        seen.add(r.itemCode)
        if (r.km > v.odometerKm) ctx.addIssue({ code: 'custom', path: ['records', i, 'km'], message: '현재 계기판 주행거리보다 클 수 없어요' })
      })
    })
}

export type OnboardingInput = z.infer<ReturnType<typeof onboardingSchema>>

/** 검증 결과를 화면이 쓰기 좋은 형태로: 경로('records.0.km') → 첫 오류 문구 */
export const parseOnboarding = (input: unknown, today: IsoDate): Parsed<OnboardingInput> => parseWith(onboardingSchema(today), input)
