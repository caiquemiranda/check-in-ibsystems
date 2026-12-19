import { createContext, useContext } from 'react'
import type { components } from '@/lib/api/schema'

export type CurrentUser = components['schemas']['CurrentUserResponse']

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export type LoginResult = { ok: true } | { ok: false; message: string }

export type AuthContextValue = {
  status: AuthStatus
  user: CurrentUser | null
  login: (identifier: string, password: string) => Promise<LoginResult>
  logout: () => Promise<void>
}

const PANEL_ROLES = ['ADMIN', 'SUPERVISOR']

export const AuthContext = createContext<AuthContextValue | null>(null)

export function canAccessPanel(user: CurrentUser | null | undefined): boolean {
  return user?.roles?.some((role) => PANEL_ROLES.includes(role)) ?? false
}

export function isAdmin(user: CurrentUser | null | undefined): boolean {
  return user?.roles?.includes('ADMIN') ?? false
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
