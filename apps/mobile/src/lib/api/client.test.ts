import { SessionStore } from '@/lib/auth/session'
import { memoryTokenVault } from '@/lib/auth/token-vault'
import { createApiClient } from './client'

const BASE_URL = 'https://api.example.test'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function tokens(suffix: string) {
  return { accessToken: `access-${suffix}`, refreshToken: `refresh-${suffix}`, expiresIn: 900 }
}

function requestOf(call: unknown[]): Request {
  const [input, init] = call as [RequestInfo, RequestInit | undefined]
  return input instanceof Request ? input : new Request(input, init)
}

async function setup(storedRefreshToken: string | null = null) {
  const session = new SessionStore(memoryTokenVault(storedRefreshToken))
  await session.restore()
  const fetchMock = jest.fn<Promise<Response>, Parameters<typeof fetch>>()
  const api = createApiClient(session, BASE_URL, fetchMock as unknown as typeof fetch)
  return { session, fetchMock, api }
}

describe('createApiClient', () => {
  it('sends requests to the configured api with the bearer token', async () => {
    const { session, fetchMock, api } = await setup()
    await session.start(tokens('1'))
    fetchMock.mockResolvedValueOnce(json({ name: 'Carlos' }))

    await api.GET('/api/v1/auth/me')

    const request = requestOf(fetchMock.mock.calls[0]!)
    expect(request.url).toBe(`${BASE_URL}/api/v1/auth/me`)
    expect(request.headers.get('Authorization')).toBe('Bearer access-1')
  })

  it('restores the session from the device before the first request', async () => {
    const { fetchMock, api, session } = await setup('refresh-0')
    fetchMock.mockResolvedValueOnce(json(tokens('1'))).mockResolvedValueOnce(json({}))

    await api.GET('/api/v1/auth/me')

    expect(requestOf(fetchMock.mock.calls[0]!).url).toBe(`${BASE_URL}/api/v1/auth/refresh`)
    expect(requestOf(fetchMock.mock.calls[1]!).headers.get('Authorization')).toBe('Bearer access-1')
    expect(session.refreshToken).toBe('refresh-1')
  })

  it('refreshes an expired token and retries the request', async () => {
    const { session, fetchMock, api } = await setup()
    await session.start(tokens('1'))
    fetchMock
      .mockResolvedValueOnce(json({}, 401))
      .mockResolvedValueOnce(json(tokens('2')))
      .mockResolvedValueOnce(json({ name: 'Carlos' }))

    const { data } = await api.GET('/api/v1/auth/me')

    expect(data).toEqual({ name: 'Carlos' })
    expect(requestOf(fetchMock.mock.calls[2]!).headers.get('Authorization')).toBe('Bearer access-2')
  })

  it('ends the session when the refresh token is rejected', async () => {
    const { session, fetchMock, api } = await setup()
    await session.start(tokens('1'))
    fetchMock.mockResolvedValueOnce(json({}, 401)).mockResolvedValueOnce(json({}, 401))

    await api.GET('/api/v1/auth/me')

    expect(session.refreshToken).toBeNull()
  })

  it('keeps the session when the server is unreachable during refresh', async () => {
    const { session, fetchMock, api } = await setup('refresh-0')
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'))
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'))

    await expect(api.GET('/api/v1/auth/me')).rejects.toThrow('Network request failed')

    expect(session.refreshToken).toBe('refresh-0')
  })
})
