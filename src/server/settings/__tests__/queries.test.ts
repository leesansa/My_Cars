import { beforeEach, describe, expect, it } from 'vitest'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { createVehicleFromOnboarding } from '@/server/vehicles/onboarding'
import { getSettings, getSettingsPage } from '../queries'

const TODAY = '2026-11-26'
let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
  await t.client.exec(`insert into users (id) values ('a'), ('b');
    insert into accounts (user_id, type, provider, provider_account_id) values ('a', 'oauth', 'google', 'g1')`)
  await createVehicleFromOnboarding(t.db, 'a', {
    vehicleModelId: 'hyundai-avante-cn7', customModelName: null, modelYear: 2021, fuelType: 'GASOLINE', nickname: '내 아반떼',
    odometerKm: 42000, odometerDate: '2026-11-01', dailyKm: 31, records: [],
  }, TODAY)
})

describe('getSettings', () => {
  it('내 차 · 계정 (Figma 18:90)', async () => {
    expect(await getSettings(t.db, 'a')).toEqual({
      vehicleLabel: '내 아반떼 · CN7 · 2021 · 가솔린',
      vehicleInfo: '현대 아반떼 · 2021년식',
      dailyKm: '31 km · 월 약 942 km',
      loginProvider: 'Google 계정',
    })
  })

  it('차가 없으면 null', async () => {
    expect(await getSettings(t.db, 'b')).toBeNull()
    expect(await getSettingsPage(t.db, 'b')).toBeNull()
  })

  it('설정 페이지: 내 차와 알림 설정을 한 번에', async () => {
    const page = await getSettingsPage(t.db, 'a')
    expect(page?.settings.loginProvider).toBe('Google 계정')
    expect(page?.notifications.devices).toEqual([])
  })
})
