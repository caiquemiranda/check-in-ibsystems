import { ed25519 } from '@noble/curves/ed25519.js'
import * as Crypto from 'expo-crypto'
import { fromBase64, toBase64 } from './base64'
import { defaultIdentityStorage, type IdentityStorage } from './identity-storage'

export type DeviceIdentity = {
  installationId: string
  publicKey: string
  secretKey: Uint8Array
}

type StoredIdentity = {
  installationId: string
  secretKey: string
}

function parse(value: string | null): StoredIdentity | null {
  if (!value) return null
  try {
    const stored = JSON.parse(value) as Partial<StoredIdentity>
    return stored.installationId && stored.secretKey
      ? { installationId: stored.installationId, secretKey: stored.secretKey }
      : null
  } catch {
    return null
  }
}

export async function loadDeviceIdentity(
  storage: IdentityStorage = defaultIdentityStorage,
): Promise<DeviceIdentity> {
  let stored = parse(await storage.read())
  if (!stored) {
    stored = {
      installationId: Crypto.randomUUID(),
      secretKey: toBase64(Crypto.getRandomBytes(32)),
    }
    await storage.write(JSON.stringify(stored))
  }
  const secretKey = fromBase64(stored.secretKey)
  return {
    installationId: stored.installationId,
    publicKey: toBase64(ed25519.getPublicKey(secretKey)),
    secretKey,
  }
}
