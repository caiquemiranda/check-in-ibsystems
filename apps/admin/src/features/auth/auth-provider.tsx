import { useQuery, useQueryClient } from '@tanstack/react-query'
import { type ReactNode, useCallback, useMemo, useSyncExternalStore } from 'react'
import { ApiContext } from '@/lib/api/api-context'
import type { ApiClient } from '@/lib/api/client'
import type { SessionStore, TokenResponse } from '@/lib/auth/session'
import {
  AuthContext,
  type AuthContextValue,
  type AuthStatus,
  canAccessPanel,
  type CurrentUser,
  type LoginResult,
} from './auth-context'

const CURRENT_USER_KEY = ['auth', 'me'] as const

const INVALID_CREDENTIALS = 'CPF, matrícula ou senha incorretos.'
const RESTRICTED_ACCESS = 'Seu perfil não tem acesso ao painel administrativo.'
const UNAVAILABLE = 'Não foi possível conectar ao servidor. Tente novamente.'

type AuthProviderProps = {
  api: ApiClient
  session: SessionStore
  children: ReactNode
}

function isTokenResponse(value: Partial<TokenResponse> | undefined): value is TokenResponse {
  return Boolean(value?.accessToken && value.refreshToken && value.expiresIn)
}

export function AuthProvider({ api, session, children }: AuthProviderProps) {
  const queryClient = useQueryClient()
  const hasSession = useSyncExternalStore(
    (listener) => session.subscribe(listener),
    () => session.refreshToken !== null,
  )

  const fetchCurrentUser = useCallback(async (): Promise<CurrentUser> => {
    const { data, error } = await api.GET('/api/v1/auth/me')
    if (!data) {
      throw error ?? new Error('Unable to load current user')
    }
    return data
  }, [api])

  const currentUser = useQuery({
    queryKey: CURRENT_USER_KEY,
    queryFn: fetchCurrentUser,
    enabled: hasSession,
    staleTime: Infinity,
    retry: false,
  })

  const user = hasSession && canAccessPanel(currentUser.data) ? currentUser.data! : null

  let status: AuthStatus = 'anonymous'
  if (user) {
    status = 'authenticated'
  } else if (hasSession && currentUser.isPending) {
    status = 'loading'
  }

  const login = useCallback(
    async (identifier: string, password: string): Promise<LoginResult> => {
      try {
        const { data, response } = await api.POST('/api/v1/auth/login', {
          body: { identifier, password },
        })
        if (!isTokenResponse(data)) {
          return {
            ok: false,
            message: response.status === 401 ? INVALID_CREDENTIALS : UNAVAILABLE,
          }
        }
        session.start(data)
        const current = await queryClient.fetchQuery({
          queryKey: CURRENT_USER_KEY,
          queryFn: fetchCurrentUser,
        })
        if (!canAccessPanel(current)) {
          session.clear()
          queryClient.removeQueries({ queryKey: CURRENT_USER_KEY })
          return { ok: false, message: RESTRICTED_ACCESS }
        }
        return { ok: true }
      } catch {
        session.clear()
        return { ok: false, message: UNAVAILABLE }
      }
    },
    [api, session, queryClient, fetchCurrentUser],
  )

  const logout = useCallback(async () => {
    const refreshToken = session.refreshToken
    session.clear()
    queryClient.clear()
    if (refreshToken) {
      await api.POST('/api/v1/auth/logout', { body: { refreshToken } }).catch(() => undefined)
    }
  }, [api, session, queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, login, logout }),
    [status, user, login, logout],
  )

  return (
    <ApiContext.Provider value={api}>
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    </ApiContext.Provider>
  )
}
