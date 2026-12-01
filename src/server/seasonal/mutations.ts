// 계절 점검 체크 (설계 기능 자). 이번 시즌 · 내 차 연료에 해당하는 항목만, 시즌 키는 오늘(KST) 기준
import { and, eq } from 'drizzle-orm'
import type { IsoDate } from '@/lib/domain/types'
import { seasonalItemsFor, seasonOf } from '@/lib/domain/season'
import type { Db } from '@/server/db/client'
import { seasonalChecks, seasonalItems } from '@/server/db/schema'
import { getUserVehicle } from '@/server/vehicles/queries'

export async function setSeasonalCheck(db: Db, userId: string, seasonalItemId: string, checked: boolean, today: IsoDate): Promise<{ ok: true } | { ok: false; reason: 'NOT_FOUND' }> {
  const vehicle = await getUserVehicle(db, userId)
  if (!vehicle) return { ok: false, reason: 'NOT_FOUND' }
  const { season, seasonKey } = seasonOf(today)
  const items = seasonalItemsFor(await db.select().from(seasonalItems), season, vehicle.fuelType)
  if (!items.some((i) => i.id === seasonalItemId)) return { ok: false, reason: 'NOT_FOUND' }

  const key = { vehicleId: vehicle.id, seasonKey, seasonalItemId }
  if (checked) await db.insert(seasonalChecks).values(key).onConflictDoNothing()
  else await db.delete(seasonalChecks).where(and(eq(seasonalChecks.vehicleId, key.vehicleId), eq(seasonalChecks.seasonKey, seasonKey), eq(seasonalChecks.seasonalItemId, seasonalItemId)))
  return { ok: true }
}
