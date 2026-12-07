// 일일 알림 작업 (설계 10.2): 차마다 알림 후보 → 알림함에 저장(dedupe_key 로 한 번만) → 새로 생긴 것만 묶어서 푸시
// 푸시 구독이 없어도 알림함에는 기록된다. 발송 실패는 로그만 남긴다(알림함엔 이미 있음)
import { and, eq, inArray } from 'drizzle-orm'
import { alertCandidates, type AlertPrefs } from '@/lib/domain/alerts'
import { toKstDate } from '@/lib/domain/dates'
import { seasonalItemsFor, seasonOf } from '@/lib/domain/season'
import { bundlePush, itemMessage, type Message, seasonalMessage } from '@/lib/notifications/message'
import type { Db } from '@/server/db/client'
import { notificationPrefs, notifications, seasonalItems, users, vehicles } from '@/server/db/schema'
import type { PushPayload } from '@/server/push/send'
import { loadReferenceData, loadVehicleContext } from '@/server/vehicles/context'

export const DEFAULT_PREFS: AlertPrefs = { dueSoon: true, overdue: true, seasonal: true, allOff: false }

type Push = (userId: string, payload: PushPayload) => Promise<unknown>

export async function runDailyNotifications(db: Db, now: Date, push: Push): Promise<{ users: number; created: number; pushed: number }> {
  const today = toKstDate(now)
  const { season } = seasonOf(today)
  // 차가 있고 데모가 아닌 사용자 (전체 끄기는 아래 alertCandidates 가 빈 목록으로 거른다)
  const owners = await db.selectDistinct({ userId: vehicles.userId }).from(vehicles)
    .innerJoin(users, eq(users.id, vehicles.userId)).where(eq(users.isDemo, false))
  const prefRows = owners.length
    ? await db.select().from(notificationPrefs).where(inArray(notificationPrefs.userId, owners.map((o) => o.userId)))
    : []
  const prefsOf = new Map(prefRows.map((p) => [p.userId, p]))
  // 규칙 · 항목 · 계절 항목은 모든 차가 같아서 한 번만 읽는다
  const [allSeasonal, reference] = await Promise.all([db.select().from(seasonalItems), loadReferenceData(db)])

  let created = 0
  let pushed = 0
  for (const { userId } of owners) {
    try {
      const prefs = prefsOf.get(userId) ?? DEFAULT_PREFS
      if (prefs.allOff) continue
      const ctx = await loadVehicleContext(db, userId, reference)
      if (!ctx) continue
      const vehicleId = ctx.vehicle.id
      const results = ctx.evaluate(today)
      const prior = await db.select({ dedupeKey: notifications.dedupeKey, createdAt: notifications.createdAt })
        .from(notifications).where(and(eq(notifications.userId, userId), eq(notifications.vehicleId, vehicleId)))

      const rows: (Message & { type: 'DUE_SOON' | 'OVERDUE' | 'SEASONAL'; itemCode: string | null; dedupeKey: string; name: string })[] = []
      for (const c of alertCandidates({ vehicleId, results, prior, prefs, today })) {
        if (c.type === 'SEASONAL') {
          const labels = seasonalItemsFor(allSeasonal, season, ctx.vehicle.fuelType).sort((a, b) => a.sortOrder - b.sortOrder).map((i) => i.label)
          rows.push({ ...c, ...seasonalMessage(season, labels), name: '계절 점검' })
          continue
        }
        const result = results.find((r) => r.itemCode === c.itemCode)
        const name = ctx.itemByCode.get(c.itemCode ?? '')?.name
        if (!result || !name) continue
        rows.push({ ...c, ...itemMessage(name, result, today), name })
      }
      if (!rows.length) continue

      // 같은 날 두 번 돌아도 dedupe_key 가 같으면 넣지 않는다 (중복 방지의 핵심)
      const inserted = await db.insert(notifications)
        .values(rows.map(({ type, itemCode, dedupeKey, title, body, url }) => ({ userId, vehicleId, type, itemCode, dedupeKey, title, body, url })))
        .onConflictDoNothing({ target: notifications.dedupeKey })
        .returning({ dedupeKey: notifications.dedupeKey })
      if (!inserted.length) continue
      created += inserted.length

      const insertedKeys = new Set(inserted.map((i) => i.dedupeKey))
      const fresh = rows.filter((r) => insertedKeys.has(r.dedupeKey))
      try {
        await push(userId, bundlePush(fresh, fresh.map((r) => r.name)))
        pushed++
      } catch (e) {
        console.warn(`[daily] 푸시 실패 user=${userId}`, e)
      }
    } catch (e) {
      // 한 사람 계산이 실패해도 나머지는 계속
      console.error(`[daily] 알림 계산 실패 user=${userId}`, e)
    }
  }
  return { users: owners.length, created, pushed }
}
