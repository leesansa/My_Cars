import { beforeEach, describe, expect, it } from 'vitest'
import { createTestDb } from '@/server/db/test-db'
import { claimDemoSend } from '../demo'

let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
})

describe('데모 테스트 알림 10분 제한', () => {
  it('같은 기기는 10분에 한 번, 다른 기기는 따로', async () => {
    const at = (min: number) => new Date(Date.UTC(2026, 11, 2, 3, min))
    expect(await claimDemoSend(t.db, 'https://push.example/a', at(0))).toBe(true)
    expect(await claimDemoSend(t.db, 'https://push.example/a', at(9))).toBe(false)
    expect(await claimDemoSend(t.db, 'https://push.example/b', at(9))).toBe(true)
    expect(await claimDemoSend(t.db, 'https://push.example/a', at(11))).toBe(true)
    // 구독 주소 자체는 저장하지 않는다 (해시만)
    const rows = (await t.client.query<{ endpoint_hash: string }>('select endpoint_hash from demo_push_sends')).rows
    expect(rows.every((r) => /^[0-9a-f]{64}$/.test(r.endpoint_hash))).toBe(true)
  })
})
