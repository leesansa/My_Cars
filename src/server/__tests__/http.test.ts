import { describe, expect, it, vi } from 'vitest'
import { UnauthorizedError } from '@/server/auth/errors'
import { HttpError, readJson, requireJobToken, route } from '../http'

const req = (body: string, auth?: string) =>
  new Request('http://localhost/x', { method: 'POST', body, headers: auth ? { authorization: auth } : {} })

describe('route', () => {
  it('HttpError 는 그 상태 코드와 한국어 오류 JSON', async () => {
    const res = await route(async () => { throw new HttpError(400, '구독 정보가 올바르지 않습니다') })()
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: '구독 정보가 올바르지 않습니다' })
  })
  it('로그인 안 됨은 401', async () => {
    const res = await route(async () => { throw new UnauthorizedError() })()
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: '로그인이 필요합니다' })
  })
  it('그 밖의 오류는 그대로 던진다 (Next 가 500, 내부 정보는 응답에 안 나감)', async () => {
    await expect(route(async () => { throw new Error('db down') })()).rejects.toThrow('db down')
  })
  it('성공 응답은 그대로, 인자도 넘긴다', async () => {
    const res = await route(async (r: Request) => Response.json({ method: r.method }))(req('{}'))
    expect(await res.json()).toEqual({ method: 'POST' })
  })
})

describe('readJson', () => {
  it('JSON 이 아니면 null', async () => {
    expect(await readJson(req('{"a":1}'))).toEqual({ a: 1 })
    expect(await readJson(req('not json'))).toBeNull()
  })
})

describe('requireJobToken', () => {
  it('CRON_SECRET Bearer 가 맞으면 통과, 없거나 틀리면 401 HttpError', () => {
    vi.stubEnv('CRON_SECRET', 's3cret-s3cret-s3cret')
    expect(() => requireJobToken(req('', 'Bearer s3cret-s3cret-s3cret'))).not.toThrow()
    expect(() => requireJobToken(req('', 'Bearer wrong'))).toThrow(HttpError)
    expect(() => requireJobToken(req(''))).toThrow(expect.objectContaining({ status: 401 }))
    vi.unstubAllEnvs()
  })
  it('CRON_SECRET 이 비어 있으면 항상 401', () => {
    vi.stubEnv('CRON_SECRET', '')
    expect(() => requireJobToken(req('', 'Bearer '))).toThrow(HttpError)
    vi.unstubAllEnvs()
  })
})
