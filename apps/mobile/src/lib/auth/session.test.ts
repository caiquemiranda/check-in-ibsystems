import { SessionStore } from './session'
import { memoryTokenVault } from './token-vault'

const tokens = { accessToken: 'access', refreshToken: 'refresh', expiresIn: 900 }

describe('SessionStore', () => {
  it('restores the refresh token saved on the device', async () => {
    const store = new SessionStore(memoryTokenVault('saved-refresh'))

    expect(store.isRestored).toBe(false)
    await store.restore()

    expect(store.isRestored).toBe(true)
    expect(store.refreshToken).toBe('saved-refresh')
    expect(store.accessToken).toBeNull()
  })

  it('persists the refresh token and keeps the access token in memory', async () => {
    const vault = memoryTokenVault()
    const store = new SessionStore(vault, () => 1_000)

    const session = await store.start(tokens)

    expect(session.expiresAt).toBe(901_000)
    expect(await vault.read()).toBe('refresh')
    expect(store.accessToken).toBe('access')
  })

  it('removes the stored token and notifies listeners when cleared', async () => {
    const vault = memoryTokenVault()
    const store = new SessionStore(vault)
    const listener = jest.fn()
    store.subscribe(listener)
    await store.start(tokens)

    await store.clear()

    expect(store.refreshToken).toBeNull()
    expect(await vault.read()).toBeNull()
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
