import { beforeEach, describe, expect, it } from 'vitest'
import { createTestDb } from '@/server/db/test-db'
import { upsertSubscription } from '@/server/push/subscriptions'
import { getPrefs, listDevices, removeDevice, setPref } from '../prefs'

let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
  await t.client.exec(`insert into users (id) values ('a'), ('b')`)
})

describe('알림 설정', () => {
  it('기본은 모두 켜짐, 한 칸씩 바꾼다', async () => {
    expect(await getPrefs(t.db, 'a')).toEqual({ dueSoon: true, overdue: true, seasonal: true, allOff: false })
    expect(await setPref(t.db, 'a', 'seasonal', false)).toBe(true)
    expect(await setPref(t.db, 'a', 'allOff', true)).toBe(true)
    expect(await getPrefs(t.db, 'a')).toEqual({ dueSoon: true, overdue: true, seasonal: false, allOff: true })
    expect(await getPrefs(t.db, 'b')).toMatchObject({ seasonal: true })
  })

  it('모르는 키 · 불리언이 아닌 값은 거절', async () => {
    expect(await setPref(t.db, 'a', 'userId', true)).toBe(false)
    expect(await setPref(t.db, 'a', 'seasonal', 'no')).toBe(false)
  })

  it('구독 기기 목록 · 본인 것만 해제', async () => {
    const sub = (n: string) => ({ endpoint: `https://push.example/${n}`, p256dh: 'p', auth: 'a' })
    await upsertSubscription(t.db, 'a', sub('1'), 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36')
    await upsertSubscription(t.db, 'b', sub('2'))
    const [mine] = await listDevices(t.db, 'a')
    expect(mine).toMatchObject({ endpoint: 'https://push.example/1', label: 'Chrome · Windows' })
    const [theirs] = await listDevices(t.db, 'b')
    await removeDevice(t.db, 'a', theirs.id)
    expect(await listDevices(t.db, 'b')).toHaveLength(1)
    await removeDevice(t.db, 'a', mine.id)
    expect(await listDevices(t.db, 'a')).toEqual([])
  })
})
