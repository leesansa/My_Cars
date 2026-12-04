import { and, eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { maintenanceItems, maintenanceRules, seasonalItems, vehicleModels } from '../schema'
import { seedReferenceData } from '../seed'
import { MAINTENANCE_ITEMS, MAINTENANCE_RULES, SEASONAL_ITEMS } from '../seeds/maintenance'
import { VEHICLE_MODELS } from '../seeds/vehicle-models'
import { createTestDb } from '../test-db'

describe('VEHICLE_MODELS (설계 6.4)', () => {
  it('60~150개, id 중복 없음', () => {
    expect(VEHICLE_MODELS.length).toBeGreaterThanOrEqual(60)
    expect(VEHICLE_MODELS.length).toBeLessThanOrEqual(150)
    expect(new Set(VEHICLE_MODELS.map((m) => m.id)).size).toBe(VEHICLE_MODELS.length)
  })
  it('연료가 하나 이상이고 연식 범위가 올바르다', () => {
    expect(VEHICLE_MODELS.every((m) => m.fuelTypes.length > 0 && (m.yearTo === null || m.yearFrom <= m.yearTo))).toBe(true)
    expect(VEHICLE_MODELS.every((m) => new Set(m.fuelTypes).size === m.fuelTypes.length)).toBe(true)
  })
  it('국산 6개 제조사가 모두 있다', () => {
    for (const maker of ['현대', '기아', '제네시스', '쉐보레', '르노코리아', 'KGM']) {
      expect(VEHICLE_MODELS.some((m) => m.maker === maker)).toBe(true)
    }
  })
  it('온보딩 테스트가 쓰는 아반떼 CN7 이 있다', () => {
    expect(VEHICLE_MODELS.find((m) => m.id === 'hyundai-avante-cn7')).toMatchObject({ maker: '현대', name: '아반떼', generation: 'CN7' })
  })
})

describe('seedReferenceData', () => {
  it('시드 후 행 수가 상수와 같다', async () => {
    const { db } = await createTestDb()
    expect(await seedReferenceData(db)).toEqual({
      items: MAINTENANCE_ITEMS.length, models: VEHICLE_MODELS.length, rules: MAINTENANCE_RULES.length, seasonal: SEASONAL_ITEMS.length,
    })
    expect(await db.$count(maintenanceItems)).toBe(MAINTENANCE_ITEMS.length)
    expect(await db.$count(vehicleModels)).toBe(VEHICLE_MODELS.length)
    expect(await db.$count(maintenanceRules)).toBe(MAINTENANCE_RULES.length)
    expect(await db.$count(seasonalItems)).toBe(SEASONAL_ITEMS.length)
  })

  it('두 번 돌려도 중복 행이 없다', async () => {
    const { db } = await createTestDb()
    await seedReferenceData(db)
    await seedReferenceData(db)
    expect(await db.$count(vehicleModels)).toBe(VEHICLE_MODELS.length)
    expect(await db.$count(maintenanceRules)).toBe(MAINTENANCE_RULES.length)
    expect(await db.$count(seasonalItems)).toBe(SEASONAL_ITEMS.length)
  })

  it('이미 있는 행은 상수 값으로 갱신된다', async () => {
    const { db } = await createTestDb()
    await seedReferenceData(db)
    const oil = and(eq(maintenanceRules.itemCode, 'ENGINE_OIL'), eq(maintenanceRules.fuelType, 'GASOLINE'))
    await db.update(maintenanceRules).set({ intervalKm: 1 }).where(oil)
    await db.update(maintenanceItems).set({ name: '옛 이름' }).where(eq(maintenanceItems.code, 'WIPER'))
    await db.update(vehicleModels).set({ fuelTypes: ['EV'] }).where(eq(vehicleModels.id, 'hyundai-avante-cn7'))
    await seedReferenceData(db)
    expect((await db.select().from(maintenanceRules).where(oil))[0].intervalKm).toBe(10000)
    expect((await db.select().from(maintenanceItems).where(eq(maintenanceItems.code, 'WIPER')))[0].name).toBe('와이퍼 블레이드')
    expect((await db.select().from(vehicleModels).where(eq(vehicleModels.id, 'hyundai-avante-cn7')))[0].fuelTypes)
      .toEqual(VEHICLE_MODELS.find((m) => m.id === 'hyundai-avante-cn7')!.fuelTypes)
  })
})
