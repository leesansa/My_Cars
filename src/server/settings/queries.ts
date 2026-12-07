// 설정 화면 조회: 내 차 요약 · 로그인 계정 · 알림 설정과 구독 기기 · 지도 북마크
import { eq } from 'drizzle-orm'
import { monthlyFromDaily } from '@/lib/domain/odometer'
import { formatKm } from '@/lib/format'
import type { Bookmark } from '@/lib/map/bookmarks'
import { listBookmarks } from '@/server/bookmarks/bookmarks'
import type { Db } from '@/server/db/client'
import { accounts } from '@/server/db/schema'
import { getNotificationSettings } from '@/server/notifications/prefs'
import { getVehicleSummary } from '@/server/vehicles/queries'
import type { NotificationSettings, SettingsView } from '@/types'

const PROVIDER_LABELS: Record<string, string> = { google: 'Google 계정', kakao: '카카오 계정' }

export async function getSettings(db: Db, userId: string): Promise<SettingsView | null> {
  const [ctx, [account]] = await Promise.all([
    getVehicleSummary(db, userId),
    db.select({ provider: accounts.provider }).from(accounts).where(eq(accounts.userId, userId)).limit(1),
  ])
  if (!ctx) return null
  const { vehicle, model } = ctx
  return {
    vehicleLabel: ctx.label,
    vehicleInfo: `${model ? `${model.maker} ${model.name}` : vehicle.customModelName} · ${vehicle.modelYear}년식`,
    dailyKm: `${formatKm(vehicle.dailyKm)} km · 월 약 ${formatKm(monthlyFromDaily(vehicle.dailyKm))} km`,
    loginProvider: (account && PROVIDER_LABELS[account.provider]) ?? '소셜 계정',
  }
}

/** 설정 페이지 한 번에: 차가 없으면 null (→ 온보딩) */
export async function getSettingsPage(db: Db, userId: string): Promise<{ settings: SettingsView; notifications: NotificationSettings; bookmarks: Bookmark[] } | null> {
  const [settings, notifications, bookmarks] = await Promise.all([getSettings(db, userId), getNotificationSettings(db, userId), listBookmarks(db, userId)])
  return settings && { settings, notifications, bookmarks }
}
