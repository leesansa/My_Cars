import { beforeEach, describe, expect, it } from 'vitest'
import { notifications } from '@/server/db/schema'
import { createTestDb } from '@/server/db/test-db'
import { markAllRead, openNotification } from '../mutations'
import { countUnread, getInbox } from '../queries'

let t: Awaited<ReturnType<typeof createTestDb>>
beforeEach(async () => {
  t = await createTestDb()
  await t.client.exec(`insert into users (id) values ('a'), ('b')`)
  const n = (id: string, userId: string, createdAt: string) =>
    ({ id, userId, type: 'DUE_SOON' as const, dedupeKey: id, title: id, body: '', url: `/maintenance/${id}`, createdAt })
  await t.db.insert(notifications).values([n('n1', 'a', '2026-11-26T00:00:00Z'), n('n2', 'a', '2026-11-01T00:00:00Z'), n('x', 'b', '2026-11-26T00:00:00Z')])
})

describe('알림함', () => {
  it('내 알림만, 안 읽음 필터와 개수', async () => {
    const all = await getInbox(t.db, 'a', 'all')
    expect(all).toMatchObject({ unread: 2, total: 2, vehicleLabel: '' })
    expect(all.groups.map((g) => g.date)).toEqual(['11월 26일', '11월 1일'])

    expect(await openNotification(t.db, 'a', 'n1')).toBe('/maintenance/n1')
    const unread = await getInbox(t.db, 'a', 'unread')
    expect(unread).toMatchObject({ unread: 1, total: 1 })
  })

  it('다른 사람 알림은 열 수 없고, 모두 읽음은 내 것만', async () => {
    expect(await openNotification(t.db, 'a', 'x')).toBeNull()
    await markAllRead(t.db, 'a')
    expect((await getInbox(t.db, 'a', 'all')).unread).toBe(0)
    expect((await getInbox(t.db, 'b', 'all')).unread).toBe(1)
    expect(await countUnread(t.db, 'a')).toBe(0)
    expect(await countUnread(t.db, 'b')).toBe(1)
  })
})
