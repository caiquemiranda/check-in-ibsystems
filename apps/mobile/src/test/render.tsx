import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import { AuthProvider } from '@/features/auth/auth-provider'
import { createApiClient } from '@/lib/api/client'
import { SessionStore } from '@/lib/auth/session'
import { memoryTokenVault } from '@/lib/auth/token-vault'

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

export function tokens(suffix = '1') {
  return { accessToken: `access-${suffix}`, refreshToken: `refresh-${suffix}`, expiresIn: 900 }
}

export const employee = {
  id: '6b1f6a3e-0000-4000-8000-000000000002',
  name: 'Carlos Souza',
  cpf: '52998224725',
  registration: '1001',
  roles: ['EMPLOYEE'],
}

type FetchMock = jest.Mock<Promise<Response>, Parameters<typeof fetch>>

type RenderOptions = {
  storedRefreshToken?: string | null
  responses?: (fetchMock: FetchMock) => void
}

export async function renderWithAuth(
  ui: ReactElement,
  { storedRefreshToken = null, responses }: RenderOptions = {},
) {
  const fetchMock: FetchMock = jest.fn()
  responses?.(fetchMock)
  const session = new SessionStore(memoryTokenVault(storedRefreshToken))
  const api = createApiClient(session, 'https://api.example.test', fetchMock as typeof fetch)
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const result = await render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider api={api} session={session}>
        {ui}
      </AuthProvider>
    </QueryClientProvider>,
  )
  return { ...result, fetchMock, session }
}
