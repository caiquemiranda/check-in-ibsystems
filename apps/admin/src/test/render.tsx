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
