import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { vi } from 'vitest'
import { AuthProvider } from '@/features/auth/auth-provider'
import { createApiClient } from '@/lib/api/client'
import { SessionStore } from '@/lib/auth/session'

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export function tokens(suffix = '1') {
  return { accessToken: `access-${suffix}`, refreshToken: `refresh-${suffix}`, expiresIn: 900 }
}

export const adminUser = {
  id: '6b1f6a3e-0000-4000-8000-000000000001',
  name: 'Ana Costa',
  cpf: '52998224725',
  roles: ['ADMIN'],
}

export function renderWithAuth(routes: RouteObject[], initialPath: string) {
  window.sessionStorage.clear()
  const fetchMock = vi.fn<typeof fetch>()
  const session = new SessionStore(window.sessionStorage)
  const api = createApiClient(session, fetchMock)
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const result = render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider api={api} session={session}>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
  return { ...result, fetchMock, session, router }
}

export const supervisorUser = { ...adminUser, name: 'Bruno Lima', roles: ['SUPERVISOR'] }

type RouteHandler = (request: Request) => Response | Promise<Response>

export function renderSignedIn(
  routes: RouteObject[],
  initialPath: string,
  handlers: Record<string, RouteHandler>,
  user: typeof adminUser = adminUser,
) {
  window.sessionStorage.clear()
  const session = new SessionStore(window.sessionStorage)
  session.start(tokens())
  const requests: Request[] = []
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const request = input instanceof Request ? input : new Request(input, init)
    requests.push(request.clone())
    const url = new URL(request.url)
    const key = `${request.method} ${url.pathname}`
    if (key === 'GET /api/v1/auth/me') {
      return json(user)
    }
    const handler = handlers[key]
    if (!handler) {
      return json({ status: 404, code: 'not_found', detail: `Unhandled ${key}` }, 404)
    }
    return handler(request)
  })
  const api = createApiClient(session, fetchMock)
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const result = render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider api={api} session={session}>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
  return { ...result, fetchMock, requests, router }
}

export async function bodyOf(request: Request): Promise<Record<string, unknown>> {
  return (await request.json()) as Record<string, unknown>
}
