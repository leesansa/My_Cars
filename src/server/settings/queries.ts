// 설정 화면 조회: 내 차 요약과 로그인 계정 (알림 · 탈퇴는 계획 5)
import { eq } from 'drizzle-orm'
import { monthlyFromDaily } from '@/lib/domain/odometer'
import { formatKm } from '@/lib/format'
import type { Db } from '@/server/db/client'
import { accounts } from '@/server/db/schema'
import { loadVehicleContext } from '@/server/vehicles/context'
import type { SettingsView } from '@/types'

const PROVIDER_LABELS: Record<string, string> = { google: 'Google 계정', kakao: '카카오 계정' }

export async function getSettings(db: Db, userId: string): Promise<SettingsView | null> {
  const [ctx, [account]] = await Promise.all([
    loadVehicleContext(db, userId),
    db.select({ provider: accounts.provider }).from(accounts).where(eq(accounts.userId, userId)).limit(1),
  ])
  if (!ctx) return null
  const { vehicle, model } = ctx
  return {
    vehicleLabel: [ctx.title, ctx.subtitle].join(' · '),
    vehicleInfo: `${model ? `${model.maker} ${model.name}` : vehicle.customModelName} · ${vehicle.modelYear}년식`,
    dailyKm: `${formatKm(vehicle.dailyKm)} km · 월 약 ${formatKm(monthlyFromDaily(vehicle.dailyKm))} km`,
    loginProvider: (account && PROVIDER_LABELS[account.provider]) ?? '소셜 계정',
  }
}
