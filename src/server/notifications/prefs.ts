// 알림 설정(종류별 켜기 · 전체 끄기)과 구독 기기 목록. 설정 행이 없으면 기본값(모두 켜짐)
import { and, asc, eq } from 'drizzle-orm'
import type { AlertPrefs } from '@/lib/domain/alerts'
import { toKstDate } from '@/lib/domain/dates'
import { formatMonthDay } from '@/lib/format'
import { deviceLabel } from '@/lib/notifications/device'
import type { NotificationSettings } from '@/types'
import type { Db } from '@/server/db/client'
import { notificationPrefs, pushSubscriptions } from '@/server/db/schema'
import { DEFAULT_PREFS } from './daily'

export const PREF_KEYS = ['allOff', 'dueSoon', 'overdue', 'seasonal'] as const
export type PrefKey = (typeof PREF_KEYS)[number]

export async function getPrefs(db: Db, userId: string): Promise<AlertPrefs> {
  const [row] = await db.select().from(notificationPrefs).where(eq(notificationPrefs.userId, userId))
  return row ? { dueSoon: row.dueSoon, overdue: row.overdue, seasonal: row.seasonal, allOff: row.allOff } : DEFAULT_PREFS
}

/** 한 칸만 바꾼다. 키 · 값은 화면에서 오므로 여기서 다시 검사 */
export async function setPref(db: Db, userId: string, key: unknown, value: unknown): Promise<boolean> {
  if (!PREF_KEYS.includes(key as PrefKey) || typeof value !== 'boolean') return false
  await db.insert(notificationPrefs).values({ ...DEFAULT_PREFS, userId, [key as PrefKey]: value })
    .onConflictDoUpdate({ target: notificationPrefs.userId, set: { [key as PrefKey]: value } })
  return true
}

export async function listDevices(db: Db, userId: string) {
  const rows = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId)).orderBy(asc(pushSubscriptions.createdAt))
  return rows.map((r) => ({ id: r.id, endpoint: r.endpoint, label: deviceLabel(r.userAgent), createdAt: r.createdAt }))
}

export async function removeDevice(db: Db, userId: string, id: string): Promise<void> {
  await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.id, id), eq(pushSubscriptions.userId, userId)))
}

/** 설정 화면용: 설정 + 기기(이름 · 등록일 'M/D' · 휴대폰 여부) */
export async function getNotificationSettings(db: Db, userId: string): Promise<NotificationSettings> {
  const [prefs, devices] = await Promise.all([getPrefs(db, userId), listDevices(db, userId)])
  return {
    prefs,
    devices: devices.map((d) => ({
      id: d.id, endpoint: d.endpoint, label: d.label,
      registered: `${formatMonthDay(toKstDate(new Date(d.createdAt)))} 등록`,
      mobile: /iPhone|iPad|Android/.test(d.label),
    })),
  }
}
