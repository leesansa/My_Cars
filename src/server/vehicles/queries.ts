// 차량 · 차종 조회. 사용자 데이터는 항상 user_id 로 범위를 좁힌다 (설계 12장)
import { asc, eq } from 'drizzle-orm'
import type { FuelType } from '@/lib/domain/types'
import type { Db } from '@/server/db/client'
import { vehicleModels, vehicles } from '@/server/db/schema'

export interface VehicleModelOption {
  id: string
  maker: string
  name: string
  generation: string | null
  yearFrom: number
  yearTo: number | null
  fuelTypes: FuelType[]
}

export type VehicleRow = typeof vehicles.$inferSelect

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
