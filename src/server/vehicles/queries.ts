// 차량 · 차종 조회. 사용자 데이터는 항상 user_id 로 범위를 좁힌다 (설계 12장)
import { asc, eq } from 'drizzle-orm'
import { FUEL_LABELS } from '@/lib/format'
import type { Db } from '@/server/db/client'
import { vehicleModels, vehicles } from '@/server/db/schema'
import type { VehicleModelOption } from '@/types'

type VehicleRow = typeof vehicles.$inferSelect

/** 온보딩 선택 목록: 제조사 → 모델 이름(한글 순) → 최신 세대 먼저 */
export async function listVehicleModels(db: Db): Promise<VehicleModelOption[]> {
  const rows = await db.select().from(vehicleModels)
  return rows.sort((a, b) => a.maker.localeCompare(b.maker, 'ko') || a.name.localeCompare(b.name, 'ko') || b.yearFrom - a.yearFrom)
}

/** MVP 는 사용자당 차량 1대 (설계 4.1 나). 여러 대가 생겨도 처음 등록한 차를 쓴다 */
export async function getUserVehicle(db: Db, userId: string): Promise<VehicleRow | null> {
  const [row] = await db.select().from(vehicles).where(eq(vehicles.userId, userId)).orderBy(asc(vehicles.createdAt)).limit(1)
  return row ?? null
}

/** 온보딩 · 차량 수정 화면: 내 차(없으면 null)와 차종 목록 */
export async function getVehicleForm(db: Db, userId: string) {
  const [vehicle, models] = await Promise.all([getUserVehicle(db, userId), listVehicleModels(db)])
  return { vehicle, models }
}

/** 화면에 표시할 차량과 차종을 한 번에 읽는다. 직접 입력한 차종도 포함한다. */
export async function getVehicleSummary(db: Db, userId: string) {
  const [row] = await db.select({
    vehicle: vehicles,
    model: { id: vehicleModels.id, maker: vehicleModels.maker, name: vehicleModels.name, generation: vehicleModels.generation },
  }).from(vehicles).leftJoin(vehicleModels, eq(vehicles.vehicleModelId, vehicleModels.id))
    .where(eq(vehicles.userId, userId)).orderBy(asc(vehicles.createdAt)).limit(1)
  if (!row) return null
  const { vehicle, model } = row
  const title = vehicle.nickname ?? model?.name ?? vehicle.customModelName ?? '내 차'
  const subtitle = [model?.generation, vehicle.modelYear, FUEL_LABELS[vehicle.fuelType]].filter(Boolean).join(' · ')
  return { vehicle, model, title, subtitle, label: `${title} · ${subtitle}` }
}
