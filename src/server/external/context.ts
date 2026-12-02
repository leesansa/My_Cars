// 지도 · 최저가 · 소식 화면 조회 (로그인 없이 열리는 화면 공용):
// 로그인했으면 내 차(연료 → 지도 기본 탭, 차종 이름 → 검색어), 정비 항목 상세에서 왔으면 그 항목
import { eq } from 'drizzle-orm'
import type { FuelType } from '@/lib/domain/types'
import type { Db } from '@/server/db/client'
import { maintenanceItems } from '@/server/db/schema'
import { getVehicleSummary } from '@/server/vehicles/queries'

export async function getSearchContext(db: Db, userId: string | null, itemCode?: string): Promise<{
  fuel: FuelType | null
  /** 뉴스 검색용 모델 이름 '아반떼' */
  modelName: string | null
  /** 쇼핑 검색용 '아반떼 CN7' */
  modelLabel: string | null
  item: { name: string; mapKeyword: string | null; shopKeyword: string | null } | null
}> {
  const [summary, item] = await Promise.all([
    userId ? getVehicleSummary(db, userId) : null,
    itemCode
      ? db.select({ name: maintenanceItems.name, mapKeyword: maintenanceItems.mapKeyword, shopKeyword: maintenanceItems.shopKeyword })
        .from(maintenanceItems).where(eq(maintenanceItems.code, itemCode)).then((r) => r[0] ?? null)
      : null,
  ])
  const model = summary?.model
  const modelName = model?.name ?? summary?.vehicle.customModelName ?? null
  return {
    fuel: summary?.vehicle.fuelType ?? null,
    modelName,
    modelLabel: model ? [model.name, model.generation].filter(Boolean).join(' ') : modelName,
    item,
  }
}
