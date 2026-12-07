// 데모 데이터 (설계 4.4, Figma 9:943): 오늘 기준 상대 날짜로 만들어 언제 열어도
// 교체 필요 1(브레이크액) · 곧 교체 2(엔진오일 · 에어컨 필터) · 보정 제안(35 → 약 45 km/일) · 예시 알림 3건이 보이게 한다.
// "지우고 다시 만들기"를 한 트랜잭션으로 (일일 작업이 매일, 데모 진입 때 없으면 한 번)
import { eq } from 'drizzle-orm'
import { addDays, addMonths } from '@/lib/domain/dates'
import { applicableRules } from '@/lib/domain/rules'
import { seasonalItemsFor, seasonOf } from '@/lib/domain/season'
import type { IsoDate } from '@/lib/domain/types'
import { formatMonthDay } from '@/lib/format'
import { seasonalMessage } from '@/lib/notifications/message'
import type { Db } from '@/server/db/client'
import { maintenanceRecords, maintenanceRules, notifications, odometerReadings, seasonalChecks, seasonalItems, users, vehicles } from '@/server/db/schema'

import { DEMO_USER_ID } from './user'

export { DEMO_USER_ID }
const MODEL_ID = 'kia-k5-dl3'
const SET_DAILY = 35
const REAL_DAILY = 45

/** 한국 시간 그날 09:00 (일일 작업이 알림을 만드는 시각) */
const at9 = (d: IsoDate) => `${d}T00:00:00.000Z`

export async function resetDemo(db: Db, today: IsoDate): Promise<void> {
  const [ruleRows, allSeasonal] = await Promise.all([
    db.select().from(maintenanceRules).where(eq(maintenanceRules.fuelType, 'GASOLINE')),
    db.select().from(seasonalItems),
  ])
  const items = applicableRules(ruleRows, 'GASOLINE', MODEL_ID).map((r) => r.itemCode)
  const { season, seasonKey } = seasonOf(today)
  const seasonList = seasonalItemsFor(allSeasonal, season, 'GASOLINE').sort((a, b) => a.sortOrder - b.sortOrder)
  const checked = seasonList.slice(0, 1)

  // 실측: 최근 실측(25일 전) 56,400 km, 그 전 120일 동안 하루 45 km 씩 → 설정값 35 와 달라 보정 제안이 뜬다
  const latest = { date: addDays(today, -25), km: 56_400 }
  const kmAt = (daysBeforeLatest: number) => latest.km - REAL_DAILY * daysBeforeLatest
  const readings = [120, 90, 30, 0].map((n, i) => ({ date: addDays(latest.date, -n), km: kmAt(n), source: i === 0 ? 'ONBOARDING' as const : 'MANUAL' as const }))
  const estimated = latest.km + SET_DAILY * 25

  // 정비 기록: 목표 세 항목은 정해진 상태가 나오게, 나머지는 두 달 전 교체해서 양호
  const special: Record<string, { date: IsoDate; km: number }> = {
    BRAKE_FLUID: { date: addDays(addMonths(today, -24), -15), km: 30_000 }, // 기간 24개월 초과
    ENGINE_OIL: { date: addDays(today, -150), km: estimated + 400 - 10_000 }, // 약 400 km 남음
    AC_FILTER: { date: addDays(addMonths(today, -6), 12), km: 49_900 }, // 약 12일 남음
  }
  const normal = { date: addDays(today, -60), km: kmAt(35) }

  await db.transaction(async (tx) => {
    await tx.insert(users).values({ id: DEMO_USER_ID, name: '데모 사용자', isDemo: true }).onConflictDoNothing()
    // 차를 지우면 실측 · 기록 · 체크 · 보정 기록이 CASCADE 로 함께 지워진다. 알림은 사용자에 붙어 있어서 따로
    await tx.delete(vehicles).where(eq(vehicles.userId, DEMO_USER_ID))
    await tx.delete(notifications).where(eq(notifications.userId, DEMO_USER_ID))

    const [v] = await tx.insert(vehicles).values({
      userId: DEMO_USER_ID, vehicleModelId: MODEL_ID, modelYear: 2020, fuelType: 'GASOLINE', nickname: '데모 K5', dailyKm: SET_DAILY,
    }).returning({ id: vehicles.id })
    await tx.insert(odometerReadings).values(readings.map((r) => ({ ...r, vehicleId: v.id })))
    await tx.insert(maintenanceRecords).values(items.map((itemCode) => ({
      vehicleId: v.id, itemCode, ...(special[itemCode] ?? normal), source: 'MANUAL' as const,
    })))
    if (checked.length) await tx.insert(seasonalChecks).values(checked.map((i) => ({ vehicleId: v.id, seasonKey, seasonalItemId: i.id })))
    // 예시 알림 (Figma 16:951). 실제 일일 작업은 데모를 건너뛰므로 dedupe_key 는 데모 전용
    await tx.insert(notifications).values([
      { type: 'OVERDUE' as const, itemCode: 'BRAKE_FLUID', title: '브레이크액 교체 시기가 지났어요', body: '마지막 교체 후 24개월이 지났어요.', url: '/maintenance/BRAKE_FLUID', createdAt: at9(today), readAt: null },
      { type: 'DUE_SOON' as const, itemCode: 'ENGINE_OIL', title: '엔진오일·오일필터 교체 시기가 다가와요', body: `${formatMonthDay(addDays(today, 12))} 교체 예정이에요.`, url: '/maintenance/ENGINE_OIL', createdAt: at9(addDays(today, -22)), readAt: null },
      { type: 'SEASONAL' as const, itemCode: null, ...seasonalMessage(season, seasonList.map((i) => i.label)), createdAt: at9(addDays(today, -25)), readAt: at9(addDays(today, -24)) },
    ].map((n, i) => ({ ...n, userId: DEMO_USER_ID, vehicleId: v.id, dedupeKey: `DEMO:${i}` })))
  })
}

/** 데모 차가 없을 때만 만든다 (프리뷰 DB 처럼 일일 작업이 아직 안 돈 곳) */
export async function ensureDemo(db: Db, today: IsoDate): Promise<void> {
  const [v] = await db.select({ id: vehicles.id }).from(vehicles).where(eq(vehicles.userId, DEMO_USER_ID)).limit(1)
  if (!v) await resetDemo(db, today)
}
