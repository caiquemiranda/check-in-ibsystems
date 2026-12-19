import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'
import * as Crypto from 'expo-crypto'
import { fromBase64, toBase64 } from '@/lib/device/base64'
import { dataFile } from './data-file'
import { type SecureValue, secureValue } from './secure-value'

const NONCE_LENGTH = 24
const KEY_LENGTH = 32

type Envelope = { generation: number; data: string }

export class UnreadableStoreError extends Error {
  constructor() {
    super('The local encrypted store cannot be read')
  }
}

export type EncryptedStore = {
  read(): Promise<string | null>
  write(value: string): Promise<void>
}

export function createEncryptedStore(
  name: string,
  key: SecureValue = secureValue(`checkin.key.${name}`),
  randomBytes: (length: number) => Uint8Array = Crypto.getRandomBytes,
): EncryptedStore {
  const slots = [dataFile(`${name}.a`), dataFile(`${name}.b`)] as const
  let generation = -1

  async function loadKey(create: boolean): Promise<Uint8Array | null> {
    const stored = await key.read()
    if (stored) return fromBase64(stored)
    if (!create) return null
    const fresh = randomBytes(KEY_LENGTH)
    await key.write(toBase64(fresh))
    return fresh
  }

  function open(raw: string | null, secret: Uint8Array): Envelope | null {
    if (!raw) return null
    try {
      const bytes = fromBase64(raw)
      const plain = xchacha20poly1305(secret, bytes.slice(0, NONCE_LENGTH)).decrypt(
        bytes.slice(NONCE_LENGTH),
      )
      return JSON.parse(new TextDecoder().decode(plain)) as Envelope
    } catch {
      return null
    }
  }

  return {
    async read() {
      const raws = await Promise.all(slots.map((slot) => slot.read()))
      if (raws.every((raw) => raw === null)) return null
      const secret = await loadKey(false)
      if (!secret) throw new UnreadableStoreError()
      const envelopes = raws
        .map((raw) => open(raw, secret))
        .filter((envelope): envelope is Envelope => envelope !== null)
      if (envelopes.length === 0) throw new UnreadableStoreError()
      const latest = envelopes.reduce((a, b) => (b.generation > a.generation ? b : a))
      generation = Math.max(generation, latest.generation)
      return latest.data
    },
    async write(value) {
      const secret = await loadKey(true)
      if (generation < 0) {
        const existing = await Promise.all(slots.map((slot) => slot.read()))
        for (const raw of existing) {
          const envelope = secret ? open(raw, secret) : null
          if (envelope) generation = Math.max(generation, envelope.generation)
        }
      }
      generation += 1
      const nonce = randomBytes(NONCE_LENGTH)
      const plain = new TextEncoder().encode(JSON.stringify({ generation, data: value }))
      const sealed = xchacha20poly1305(secret!, nonce).encrypt(plain)
      const payload = new Uint8Array(nonce.length + sealed.length)
      payload.set(nonce)
      payload.set(sealed, nonce.length)
      await slots[generation % 2]!.write(toBase64(payload))
    },
  }
}
