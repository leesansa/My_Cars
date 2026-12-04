// 차량 · 주행 습관 칸 검증 (설계 4.1 나 · 다, 12장). 온보딩과 설정의 차량 수정이 같은 칸을 쓴다.
// 차종 · 연료 · 생산 연식처럼 DB 를 봐야 하는 조건은 서버(checkVehicleModel)가 따로 확인한다
import { z } from 'zod'
import { isValidDailyKm } from '../domain/odometer'
import { FUEL_TYPES, type IsoDate } from '../domain/types'
import { optionalText, parseWith } from '../validation/fields'

/** 등록할 수 있는 가장 오래된 연식 ("기타" 직접 입력 기준. 목록 차종은 그 세대의 생산 연식) */
export const MIN_MODEL_YEAR = 1970

export function vehicleFields(today: IsoDate) {
  const thisYear = Number(today.slice(0, 4))
  return {
    vehicleModelId: z.string().min(1).nullable(),
    customModelName: optionalText(40, '모델명은 40자까지 입력할 수 있어요'),
    modelYear: z.number({ error: '연식을 골라 주세요' }).int('연식을 골라 주세요').min(MIN_MODEL_YEAR, `${MIN_MODEL_YEAR}년 이후 연식만 등록할 수 있어요`).max(thisYear + 1, '연식을 다시 확인해 주세요'),
    fuelType: z.enum(FUEL_TYPES, '연료를 골라 주세요'),
    nickname: optionalText(20, '별명은 20자까지 입력할 수 있어요'),
    dailyKm: z.number({ error: '주행거리를 입력해 주세요' }).refine(isValidDailyKm, '일 평균은 1~500km 사이로 입력해 주세요'),
  }
}

/** 차종을 고르거나 "기타" 이름을 넣거나 둘 중 하나. 다른 칸에 오류가 있어도 함께 보이게 when 으로 항상 검사 */
export const MODEL_CHOICE_CHECK: [
  (v: { vehicleModelId?: string | null; customModelName?: string | null }) => boolean,
  { path: string[]; message: string; when: () => boolean },
] = [
  (v) => (v.vehicleModelId == null) !== (v.customModelName == null),
  { path: ['vehicleModelId'], message: '모델을 고르거나 "기타"에서 모델명을 입력해 주세요', when: () => true },
]

export const vehicleEditSchema = (today: IsoDate) => z.object(vehicleFields(today)).refine(...MODEL_CHOICE_CHECK)

export const parseVehicleEdit = (input: unknown, today: IsoDate) => parseWith(vehicleEditSchema(today), input)
