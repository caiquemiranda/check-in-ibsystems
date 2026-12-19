import createClient, { type Middleware } from 'openapi-fetch'
import { config } from '@/config'
import { type SessionStore, sessionStore, type TokenResponse } from '@/lib/auth/session'
import type { paths } from './schema'

const PUBLIC_AUTH_PATHS = ['/api/v1/auth/login', '/api/v1/auth/refresh', '/api/v1/auth/logout']

export type ApiClient = ReturnType<typeof createApiClient>

export function createApiClient(
  session: SessionStore,
  baseUrl: string = config.apiUrl,
  fetchImpl: typeof fetch = globalThis.fetch,
) {
  const pendingRetries = new Map<string, Request>()
  let refreshing: Promise<boolean> | null = null

  async function refreshSession(): Promise<boolean> {
    const refreshToken = session.refreshToken
    if (!refreshToken) {
      return false
    }
    try {
      const response = await fetchImpl(`${baseUrl}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      })
      if (response.status === 401 || response.status === 400) {
        await session.clear()
        return false
      }
      if (!response.ok) {
        return false
      }
      await session.start((await response.json()) as TokenResponse)
      return true
    } catch {
      return false
    }
  }

  function refreshOnce(): Promise<boolean> {
    refreshing ??= refreshSession().finally(() => {
      refreshing = null
    })
    return refreshing
  }

  const authentication: Middleware = {
    async onRequest({ request, id, schemaPath }) {
      if (PUBLIC_AUTH_PATHS.includes(schemaPath)) {
        return request
      }
      if (!session.accessToken && session.refreshToken) {
        await refreshOnce()
      }
      if (session.accessToken) {
        request.headers.set('Authorization', `Bearer ${session.accessToken}`)
      }
      pendingRetries.set(id, request.clone())
      return request
    },

    async onResponse({ response, id }) {
      const original = pendingRetries.get(id)
      pendingRetries.delete(id)
      if (response.status !== 401 || !original) {
        return response
      }
      if (!(await refreshOnce())) {
        return response
      }
      original.headers.set('Authorization', `Bearer ${session.accessToken}`)
      return fetchImpl(original)
    },

    onError({ id }) {
      pendingRetries.delete(id)
    },
  }

  const client = createClient<paths>({ baseUrl, fetch: fetchImpl })
  client.use(authentication)

  return Object.assign(client, { refreshSession: refreshOnce })
}

export const api = createApiClient(sessionStore)
