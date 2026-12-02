// 데모 테스트 알림 (설계 4.4): 구독 정보는 저장하지 않고, 같은 기기(endpoint)는 10분에 1번만 보낸다
import { createHash } from 'node:crypto'
import { sql } from 'drizzle-orm'
import type { Db } from '@/server/db/client'
import { demoPushSends } from '@/server/db/schema'

const GAP_MS = 10 * 60 * 1000

/** 보내도 되면 시각을 기록하고 true. 10분 안에 같은 기기면 false (동시에 두 번 와도 한 번만 true) */
export async function claimDemoSend(db: Db, endpoint: string, now: Date): Promise<boolean> {
  const endpointHash = createHash('sha256').update(endpoint).digest('hex')
  const at = now.toISOString()
  const cutoff = new Date(now.getTime() - GAP_MS).toISOString()
  const rows = await db.insert(demoPushSends).values({ endpointHash, lastSentAt: at })
    .onConflictDoUpdate({ target: demoPushSends.endpointHash, set: { lastSentAt: at }, setWhere: sql`${demoPushSends.lastSentAt} < ${cutoff}` })
    .returning({ endpointHash: demoPushSends.endpointHash })
  return rows.length > 0
}
