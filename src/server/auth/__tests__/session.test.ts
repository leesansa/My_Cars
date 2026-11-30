import { beforeEach, describe, expect, it, vi } from 'vitest'

// Auth.js 설정(Neon · OAuth)을 불러오지 않도록 auth() 만 가짜로 바꾼다
const auth = vi.fn()
vi.mock('../config', () => ({ auth: () => auth() }))
// Next 의 redirect 는 예외를 던져 렌더를 멈춘다 → 같은 방식으로 흉내
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error(`REDIRECT ${url}`) } }))

const { getUserId, requirePageUser, requireUserId, UnauthorizedError } = await import('../session')

beforeEach(() => auth.mockReset())

describe('세션 헬퍼', () => {
  it('로그인하지 않았으면 getUserId 는 null', async () => {
    auth.mockResolvedValue(null)
    expect(await getUserId()).toBeNull()
  })

  it('세션에 사용자 id 가 없어도 null', async () => {
    auth.mockResolvedValue({ user: {}, expires: '2099-01-01T00:00:00.000Z' })
    expect(await getUserId()).toBeNull()
  })

  it('로그인했으면 getUserId 는 사용자 id', async () => {
    auth.mockResolvedValue({ user: { id: 'u1' }, expires: '2099-01-01T00:00:00.000Z' })
    expect(await getUserId()).toBe('u1')
  })

  it('로그인하지 않았으면 requireUserId 는 UnauthorizedError', async () => {
    auth.mockResolvedValue(null)
    await expect(requireUserId()).rejects.toBeInstanceOf(UnauthorizedError)
  })

  it('로그인했으면 requireUserId 는 사용자 id', async () => {
    auth.mockResolvedValue({ user: { id: 'u1' }, expires: '2099-01-01T00:00:00.000Z' })
    expect(await requireUserId()).toBe('u1')
  })

  it('화면(페이지 · Server Action)에서는 로그인하지 않았으면 /login 으로 보낸다', async () => {
    auth.mockResolvedValue(null)
    await expect(requirePageUser()).rejects.toThrow('REDIRECT /login')
    auth.mockResolvedValue({ user: { id: 'u1' }, expires: '2099-01-01T00:00:00.000Z' })
    expect(await requirePageUser()).toBe('u1')
  })
})
