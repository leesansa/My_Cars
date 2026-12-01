import { beforeEach, describe, expect, it } from 'vitest'
import { seedReferenceData } from '@/server/db/seed'
import { createTestDb } from '@/server/db/test-db'
import { runDailyNotifications } from '@/server/notifications/daily'
import { setPref } from '@/server/notifications/prefs'
import { upsertSubscription } from '@/server/push/subscriptions'
import { createVehicleFromOnboarding } from '@/server/vehicles/onboarding'
import { deleteAccount } from '../delete'

const TABLES = ['accounts', 'sessions', 'vehicles', 'odometer_readings', 'maintenance_records', 'notifications', 'push_subscriptions', 'notification_prefs']
const onboarding = {
  vehicleModelId: 'hyundai-avante-cn7', customModelName: null, modelYear: 2021, fuelType: 'GASOLINE', nickname: null,
  odometerKm: 42000, odometerDate: '2026-11-01', dailyKm: 31, records: [{ itemCode: 'ENGINE_OIL', month: '2025-12', km: 33300 }],
}

let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
  await seedReferenceData(t.db)
  await t.client.exec(`insert into users (id) values ('a'), ('b');
    insert into accounts (user_id, type, provider, provider_account_id) values ('a', 'oauth', 'kakao', 'k1'), ('b', 'oauth', 'google', 'g1');
    insert into sessions (session_token, user_id, expires) values ('s1', 'a', now() + interval '1 day')`)
  for (const u of ['a', 'b']) {
    await createVehicleFromOnboarding(t.db, u, onboarding, '2026-11-26')
    await upsertSubscription(t.db, u, { endpoint: `https://push.example/${u}`, p256dh: 'p', auth: 'x' })
    await setPref(t.db, u, 'seasonal', false)
  }
  await runDailyNotifications(t.db, new Date('2026-11-26T00:00:00Z'), async () => ({}))
})

async function countFor(userId: string) {
  const out: Record<string, number> = {}
  for (const table of TABLES) {
    const where = ['odometer_readings', 'maintenance_records'].includes(table)
      ? `vehicle_id in (select id from vehicles where user_id = '${userId}')` : `user_id = '${userId}'`
    out[table] = Number((await t.client.query<{ n: number }>(`select count(*)::int as n from ${table} where ${where}`)).rows[0].n)
  }
  return out
}

describe('회원 탈퇴', () => {
  it('내 데이터는 전부 지워지고 다른 사람 것은 그대로', async () => {
    const before = await countFor('a')
    expect(Object.values(before).every((n) => n > 0)).toBe(true) // 지울 게 실제로 있었는지
    const other = await countFor('b')

    await deleteAccount(t.db, 'a')

    // 차가 지워진 뒤라 기록 · 실측은 vehicle_id 로 셀 수 없어서, 표 전체 수로 확인
    const left = Number((await t.client.query<{ n: number }>(`select count(*)::int as n from maintenance_records`)).rows[0].n)
    expect(left).toBe(other.maintenance_records)
    expect(Object.values(await countFor('a')).every((n) => n === 0)).toBe(true)
    expect(await countFor('b')).toEqual(other)
    expect((await t.client.query(`select 1 from users where id = 'a'`)).rows).toEqual([])
  })
})
