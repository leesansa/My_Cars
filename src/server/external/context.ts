// 최저가 · 소식 화면 조회: 로그인했으면 차종 이름(검색어에 넣음), 정비 항목 상세에서 왔으면 그 항목
import { eq } from 'drizzle-orm'
import type { Db } from '@/server/db/client'
import { maintenanceItems } from '@/server/db/schema'
import { getVehicleSummary } from '@/server/vehicles/queries'

export async function getSearchContext(db: Db, userId: string | null, itemCode?: string): Promise<{
  /** 뉴스 검색용 모델 이름 '아반떼' */
  modelName: string | null
  /** 쇼핑 검색용 '아반떼 CN7' */
  modelLabel: string | null
  item: { name: string; shopKeyword: string | null } | null
}> {
  const [summary, item] = await Promise.all([
    userId ? getVehicleSummary(db, userId) : null,
    itemCode ? db.select({ name: maintenanceItems.name, shopKeyword: maintenanceItems.shopKeyword }).from(maintenanceItems)
      .where(eq(maintenanceItems.code, itemCode)).then((r) => r[0] ?? null) : null,
  ])
  const model = summary?.model
  const modelName = model?.name ?? summary?.vehicle.customModelName ?? null
  return { modelName, modelLabel: model ? [model.name, model.generation].filter(Boolean).join(' ') : modelName, item }
}
