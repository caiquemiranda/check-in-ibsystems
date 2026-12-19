import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SessionStore } from '@/lib/auth/session'
import { createApiClient } from './client'

const me = { id: '1', name: 'Ana', cpf: '52998224725', roles: ['ADMIN'] }

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function tokens(suffix: string) {
  return { accessToken: `access-${suffix}`, refreshToken: `refresh-${suffix}`, expiresIn: 900 }
}

async function requestOf(input: RequestInfo | URL): Promise<Request> {
  return input instanceof Request ? input : new Request(input)
}

describe('createApiClient', () => {
  let session: SessionStore

  beforeEach(() => {
    window.sessionStorage.clear()
    session = new SessionStore(window.sessionStorage)
  })

  it('sends the access token as bearer', async () => {
    session.start(tokens('1'))
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(json(me))
    const api = createApiClient(session, fetchMock)

    const { data } = await api.GET('/api/v1/auth/me')

    const request = await requestOf(fetchMock.mock.calls[0]![0])
    expect(request.headers.get('Authorization')).toBe('Bearer access-1')
    expect(data?.name).toBe('Ana')
  })

  it('refreshes once and retries when the access token expires', async () => {
    session.start(tokens('1'))
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ code: 'unauthenticated' }, 401))
      .mockResolvedValueOnce(json(tokens('2')))
      .mockResolvedValueOnce(json(me))
    const api = createApiClient(session, fetchMock)

    const { data } = await api.GET('/api/v1/auth/me')

    expect(data?.cpf).toBe('52998224725')
    expect(session.accessToken).toBe('access-2')
    const retried = await requestOf(fetchMock.mock.calls[2]![0])
    expect(retried.headers.get('Authorization')).toBe('Bearer access-2')
  })

  it('restores the session from the stored refresh token after a reload', async () => {
    session.start(tokens('1'))
    const reloaded = new SessionStore(window.sessionStorage)
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json(tokens('2')))
      .mockResolvedValueOnce(json(me))
    const api = createApiClient(reloaded, fetchMock)

    await api.GET('/api/v1/auth/me')

    const request = await requestOf(fetchMock.mock.calls[1]![0])
    expect(request.headers.get('Authorization')).toBe('Bearer access-2')
  })

  it('ends the session when the refresh token is rejected', async () => {
    session.start(tokens('1'))
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ code: 'unauthenticated' }, 401))
      .mockResolvedValueOnce(json({ code: 'invalid_refresh_token' }, 401))
    const api = createApiClient(session, fetchMock)

    const { response } = await api.GET('/api/v1/auth/me')

    expect(response.status).toBe(401)
    expect(session.current).toBeNull()
    expect(session.refreshToken).toBeNull()
  })

  it('does not attach tokens to public authentication routes', async () => {
    session.start(tokens('1'))
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(json(tokens('2')))
    const api = createApiClient(session, fetchMock)

    await api.POST('/api/v1/auth/login', { body: { identifier: 'x', password: 'y' } })

    const request = await requestOf(fetchMock.mock.calls[0]![0])
    expect(request.headers.get('Authorization')).toBeNull()
  })
})
