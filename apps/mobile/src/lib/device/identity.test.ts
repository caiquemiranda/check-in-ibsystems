import { ed25519 } from '@noble/curves/ed25519.js'
import { fromBase64 } from './base64'
import { loadDeviceIdentity } from './identity'
import { memoryIdentityStorage } from './identity-storage'

jest.mock('expo-crypto', () => {
  const { randomBytes, randomUUID } = jest.requireActual('node:crypto')
  return {
    randomUUID: () => randomUUID(),
    getRandomBytes: (size: number) => new Uint8Array(randomBytes(size)),
  }
})

describe('loadDeviceIdentity', () => {
  it('creates a persistent installation id and ed25519 key pair', async () => {
    const storage = memoryIdentityStorage()

    const first = await loadDeviceIdentity(storage)
    const second = await loadDeviceIdentity(storage)

    expect(first.installationId).toMatch(/^[0-9a-f-]{36}$/)
    expect(fromBase64(first.publicKey)).toHaveLength(32)
    expect(second).toEqual(first)
  })

  it('produces signatures that verify with the registered public key', async () => {
    const identity = await loadDeviceIdentity(memoryIdentityStorage())
    const message = new TextEncoder().encode('evento')

    const signature = ed25519.sign(message, identity.secretKey)

    expect(ed25519.verify(signature, message, fromBase64(identity.publicKey))).toBe(true)
  })

  it('replaces unreadable stored data with a new identity', async () => {
    const storage = memoryIdentityStorage('{corrupted')

    const identity = await loadDeviceIdentity(storage)

    expect(identity.installationId).toBeTruthy()
    expect(JSON.parse((await storage.read())!)).toMatchObject({
      installationId: identity.installationId,
    })
  })
})
