import { createContext, useContext } from 'react'
import type { components } from '@/lib/api/schema'

export type CurrentUser = components['schemas']['CurrentUserResponse']

export type AuthStatus = 'restoring' | 'authenticated' | 'anonymous' | 'unavailable'

export type LoginResult = { ok: true } | { ok: false; message: string }

export type AuthContextValue = {
  status: AuthStatus
  user: CurrentUser | null
  offline: boolean
  login: (identifier: string, password: string) => Promise<LoginResult>
  logout: () => Promise<void>
  retry: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function canUseApp(user: CurrentUser | null | undefined): boolean {
  return user?.roles?.includes('EMPLOYEE') ?? false
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
