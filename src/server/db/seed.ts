// 참조 데이터 시드 (설계 9.0): 정비 항목 · 차종 · 규칙 · 계절 점검. 이미 있으면 상수 값으로 갱신하는 멱등 방식.
// 빌드(vercel-build)에서 마이그레이션 뒤에 돈다. 지우지는 않는다(사용자 데이터가 참조할 수 있어서)
import { getTableColumns, sql } from 'drizzle-orm'
import type { PgTable } from 'drizzle-orm/pg-core'
import type { Db } from './client'
import { maintenanceItems, maintenanceRules, seasonalItems, vehicleModels } from './schema'
import { MAINTENANCE_ITEMS, MAINTENANCE_RULES, SEASONAL_ITEMS } from './seeds/maintenance'
import { VEHICLE_MODELS } from './seeds/vehicle-models'

/** insert … on conflict do update 의 set 절: 들어오려던 값(excluded)으로 덮는다. keys 는 TS 속성 이름 */
function fromExcluded<T extends PgTable>(table: T, keys: (keyof T['_']['columns'] & string)[]) {
  const cols = getTableColumns(table)
  return Object.fromEntries(keys.map((k) => [k, sql.raw(`excluded."${cols[k].name}"`)]))
}

export async function seedReferenceData(db: Db): Promise<{ items: number; models: number; rules: number; seasonal: number }> {
  await db.transaction(async (tx) => {
    // 외래 키 순서: 항목 · 차종 → 규칙, 계절은 독립
    await tx.insert(maintenanceItems).values(MAINTENANCE_ITEMS).onConflictDoUpdate({
      target: maintenanceItems.code,
      set: fromExcluded(maintenanceItems, ['name', 'description', 'mapKeyword', 'shopKeyword', 'sortOrder']),
    })
    await tx.insert(vehicleModels).values(VEHICLE_MODELS).onConflictDoUpdate({
      target: vehicleModels.id,
      set: fromExcluded(vehicleModels, ['maker', 'name', 'generation', 'yearFrom', 'yearTo', 'fuelTypes']),
    })
    // 고유키 (item_code, fuel_type, vehicle_model_id) 는 NULLS NOT DISTINCT 라 공통 규칙(NULL)도 충돌로 잡힌다
    await tx.insert(maintenanceRules).values(MAINTENANCE_RULES).onConflictDoUpdate({
      target: [maintenanceRules.itemCode, maintenanceRules.fuelType, maintenanceRules.vehicleModelId],
      set: fromExcluded(maintenanceRules, ['intervalKm', 'intervalMonths']),
    })
    await tx.insert(seasonalItems).values(SEASONAL_ITEMS).onConflictDoUpdate({
      target: seasonalItems.id,
      set: fromExcluded(seasonalItems, ['season', 'label', 'excludedFuelTypes', 'sortOrder']),
    })
  })
  return { items: MAINTENANCE_ITEMS.length, models: VEHICLE_MODELS.length, rules: MAINTENANCE_RULES.length, seasonal: SEASONAL_ITEMS.length }
}
