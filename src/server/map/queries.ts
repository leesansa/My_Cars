// 지도 화면 조회: 로그인했으면 차의 연료(기본 탭), 정비 항목 상세에서 왔으면 그 항목 이름 · 지도 키워드
import { eq } from 'drizzle-orm'
import type { FuelType } from '@/lib/domain/types'
import type { Db } from '@/server/db/client'
import { maintenanceItems } from '@/server/db/schema'
import { getUserVehicle } from '@/server/vehicles/queries'

export async function getMapContext(db: Db, userId: string | null, itemCode: string | undefined): Promise<{
  fuel: FuelType | null
  item: { name: string; mapKeyword: string | null } | null
}> {
  const [vehicle, item] = await Promise.all([
    userId ? getUserVehicle(db, userId) : null,
    itemCode ? db.select({ name: maintenanceItems.name, mapKeyword: maintenanceItems.mapKeyword }).from(maintenanceItems)
      .where(eq(maintenanceItems.code, itemCode)).then((r) => r[0] ?? null) : null,
  ])
  return { fuel: vehicle?.fuelType ?? null, item }
}
