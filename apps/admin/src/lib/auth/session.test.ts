import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SessionStore } from './session'

const tokens = { accessToken: 'access', refreshToken: 'refresh', expiresIn: 900 }

describe('SessionStore', () => {
  let store: SessionStore

  beforeEach(() => {
    window.sessionStorage.clear()
    store = new SessionStore(window.sessionStorage, () => 1_000)
  })

  it('keeps the access token in memory and the refresh token in storage', () => {
    store.start(tokens)

    expect(store.accessToken).toBe('access')
    expect(store.current?.expiresAt).toBe(901_000)
    expect(window.sessionStorage.getItem('checkin.refreshToken')).toBe('refresh')
  })

  it('recovers the refresh token after a reload', () => {
    store.start(tokens)

    const reloaded = new SessionStore(window.sessionStorage)

    expect(reloaded.accessToken).toBeNull()
    expect(reloaded.refreshToken).toBe('refresh')
  })

  it('notifies listeners and clears storage on logout', () => {
    const listener = vi.fn()
    store.subscribe(listener)
    store.start(tokens)

    store.clear()

    expect(listener).toHaveBeenLastCalledWith(null)
    expect(store.refreshToken).toBeNull()
  })
})
