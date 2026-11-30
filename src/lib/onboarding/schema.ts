// 온보딩 입력 검증 (설계 12장). 화면(단계 이동 전)과 서버(저장 전)가 같은 규칙을 쓴다.
// 차종 · 연료 · 규칙처럼 DB 를 봐야 하는 조건은 서버(createVehicleFromOnboarding)가 따로 확인한다
import { z } from 'zod'
import { addDays } from '../domain/dates'
import { isValidDailyKm } from '../domain/odometer'
import { FUEL_TYPES, type IsoDate } from '../domain/types'

/** 온보딩 3단계에서 묻는 항목 (설계 5.3, Figma 3단계 순서) */
export const ONBOARDING_RECORD_ITEMS = ['ENGINE_OIL', 'TIRE_REPLACE', 'BRAKE_FLUID', 'BATTERY_12V'] as const

const MAX_KM = 2_000_000

/** 'YYYY-MM-DD' 이고 실제로 있는 날짜인지 (2026-02-30 거부) */
const isRealDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && addDays(s, 0) === s

const optionalText = (max: number, message: string) =>
  z.string().trim().max(max, message).nullable().transform((s) => (s ? s : null))

export function onboardingSchema(today: IsoDate) {
  const thisYear = Number(today.slice(0, 4))
  const thisMonth = today.slice(0, 7)
  return z
    .object({
      vehicleModelId: z.string().min(1).nullable(),
      customModelName: optionalText(40, '모델명은 40자까지 입력할 수 있어요'),
      modelYear: z.number({ error: '연식을 골라 주세요' }).int('연식을 골라 주세요').min(1990, '1990년 이후 연식만 등록할 수 있어요').max(thisYear + 1, '연식을 다시 확인해 주세요'),
      fuelType: z.enum(FUEL_TYPES, '연료를 골라 주세요'),
      nickname: optionalText(20, '별명은 20자까지 입력할 수 있어요'),
      odometerKm: z.number({ error: '계기판 주행거리를 입력해 주세요' }).int('주행거리는 숫자로 입력해 주세요').min(0, '주행거리는 0 이상이어야 해요').max(MAX_KM, '주행거리를 다시 확인해 주세요'),
      odometerDate: z.string().refine(isRealDate, '날짜를 다시 확인해 주세요').refine((d) => d <= today, '기준일은 오늘 이후일 수 없어요'),
      dailyKm: z.number({ error: '주행거리를 입력해 주세요' }).refine(isValidDailyKm, '일 평균은 1~500km 사이로 입력해 주세요'),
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
    // 다른 칸에 오류가 있어도 함께 보이게 when 으로 항상 검사한다
    .refine((v) => (v.vehicleModelId == null) !== (v.customModelName == null), {
      path: ['vehicleModelId'],
      message: '모델을 고르거나 "기타"에서 모델명을 입력해 주세요',
      when: () => true,
    })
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
export type FieldErrors = Record<string, string>

/** 검증 결과를 화면이 쓰기 좋은 형태로: 경로('records.0.km') → 첫 오류 문구 */
export function parseOnboarding(input: unknown, today: IsoDate): { ok: true; data: OnboardingInput } | { ok: false; fieldErrors: FieldErrors } {
  const r = onboardingSchema(today).safeParse(input)
  if (r.success) return { ok: true, data: r.data }
  const fieldErrors: FieldErrors = {}
  for (const issue of r.error.issues) {
    const key = issue.path.join('.') || '_'
    fieldErrors[key] ??= issue.message
  }
  return { ok: false, fieldErrors }
}
