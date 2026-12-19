import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react'
import { AppState } from 'react-native'
import { ApiContext } from '@/lib/api/api-context'
import type { ApiClient } from '@/lib/api/client'
import type { SessionStore, TokenResponse } from '@/lib/auth/session'
import { readJson, secureValue } from '@/lib/storage/secure-value'
import {
  AuthContext,
  type AuthContextValue,
  type AuthStatus,
  canUseApp,
  type CurrentUser,
  type LoginResult,
} from './auth-context'

const CURRENT_USER_KEY = ['auth', 'me'] as const
const OFFLINE_RETRY_MS = 30_000

const savedProfile = secureValue('checkin.profile')

const INVALID_CREDENTIALS = 'CPF, matrícula ou senha incorretos.'
const RESTRICTED_ACCESS = 'Seu perfil não tem acesso ao registro de ponto.'
const UNAVAILABLE =
  'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.'

type SessionSnapshot = 'restoring' | 'present' | 'absent'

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
  const [signingIn, setSigningIn] = useState(false)
  const [profile, setProfile] = useState<{ loaded: boolean; user: CurrentUser | null }>({
    loaded: false,
    user: null,
  })
  const snapshot = useSyncExternalStore<SessionSnapshot>(
    (listener) => session.subscribe(listener),
    () => {
      if (!session.isRestored) return 'restoring'
      return session.refreshToken ? 'present' : 'absent'
    },
  )

  useEffect(() => {
    void session.restore()
  }, [session])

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
    enabled: snapshot === 'present',
    staleTime: Infinity,
    retry: false,
    refetchInterval: (query) => (query.state.status === 'error' ? OFFLINE_RETRY_MS : false),
  })

  useEffect(() => {
    if (snapshot === 'present') {
      let active = true
      void readJson<CurrentUser>(savedProfile).then((user) => {
        if (active) setProfile({ loaded: true, user: canUseApp(user) ? user : null })
      })
      return () => {
        active = false
      }
    }
    if (snapshot === 'absent') {
      void savedProfile.remove()
    }
    return undefined
  }, [snapshot])

  useEffect(() => {
    if (snapshot === 'present' && canUseApp(currentUser.data)) {
      void savedProfile.write(JSON.stringify(currentUser.data))
    }
  }, [snapshot, currentUser.data])

  const online = canUseApp(currentUser.data)
  const offlineUser =
    !online && snapshot === 'present' && currentUser.isError && !signingIn ? profile.user : null
  const user = snapshot === 'present' && online ? currentUser.data! : offlineUser

  useEffect(() => {
    if (!offlineUser) return undefined
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void currentUser.refetch()
    })
    return () => subscription.remove()
  }, [offlineUser, currentUser])

  let status: AuthStatus = 'anonymous'
  if (snapshot === 'restoring') {
    status = 'restoring'
  } else if (user) {
    status = 'authenticated'
  } else if (snapshot === 'present' && !signingIn) {
    status = currentUser.isError && profile.loaded ? 'unavailable' : 'restoring'
  }

  const login = useCallback(
    async (identifier: string, password: string): Promise<LoginResult> => {
      setSigningIn(true)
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
        await session.start(data)
        const current = await queryClient.fetchQuery({
          queryKey: CURRENT_USER_KEY,
          queryFn: fetchCurrentUser,
        })
        if (!canUseApp(current)) {
          await session.clear()
          queryClient.removeQueries({ queryKey: CURRENT_USER_KEY })
          return { ok: false, message: RESTRICTED_ACCESS }
        }
        return { ok: true }
      } catch {
        await session.clear()
        return { ok: false, message: UNAVAILABLE }
      } finally {
        setSigningIn(false)
      }
    },
    [api, session, queryClient, fetchCurrentUser],
  )

  const logout = useCallback(async () => {
    const refreshToken = session.refreshToken
    await savedProfile.remove()
    await session.clear()
    queryClient.clear()
    if (refreshToken) {
      await api.POST('/api/v1/auth/logout', { body: { refreshToken } }).catch(() => undefined)
    }
  }, [api, session, queryClient])

  const retry = useCallback(() => {
    void currentUser.refetch()
  }, [currentUser])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, offline: Boolean(offlineUser), login, logout, retry }),
    [status, user, offlineUser, login, logout, retry],
  )

  return (
    <ApiContext.Provider value={api}>
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    </ApiContext.Provider>
  )
}
