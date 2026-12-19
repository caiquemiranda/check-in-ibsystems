import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex } from '@noble/hashes/utils.js'
import { createEncryptedStore, type EncryptedStore } from '@/lib/storage/encrypted-store'
import { canonicalPunch, type SignedFields } from './signature'

export type QueueStatus = 'PENDING' | 'REJECTED'

export type QueuedPunch = {
  fields: SignedFields
  userId: string
  localDateTime: string
  queuedAt: string
  sequence: number
  previousHash: string
  hash: string
  status: QueueStatus
  attempts: number
  lastError?: string
}

type QueueState = {
  sequence: number
  lastHash: string
  items: QueuedPunch[]
}

const EMPTY: QueueState = { sequence: 0, lastHash: '0'.repeat(64), items: [] }

export type PunchQueue = ReturnType<typeof createPunchQueue>

export function createPunchQueue(store: EncryptedStore = createEncryptedStore('punch-queue')) {
  let state: QueueState | null = null
  let snapshot: QueuedPunch[] = []
  let tail: Promise<unknown> = Promise.resolve()
  const listeners = new Set<() => void>()

  async function load(): Promise<QueueState> {
    if (!state) {
      const raw = await store.read()
      state = raw ? (JSON.parse(raw) as QueueState) : { ...EMPTY, items: [] }
      publish()
    }
    return state
  }

  function publish() {
    snapshot = state ? [...state.items] : []
    for (const listener of listeners) listener()
  }

  function exclusive<T>(task: (current: QueueState) => Promise<T> | T, save = true): Promise<T> {
    const run = tail.then(async () => {
      const current = await load()
      const result = await task(current)
      if (save) {
        await store.write(JSON.stringify(current))
        publish()
      }
      return result
    })
    tail = run.catch(() => undefined)
    return run
  }

  function update(eventId: string, change: (item: QueuedPunch) => void) {
    return exclusive((current) => {
      const item = current.items.find((entry) => entry.fields.eventId === eventId)
      if (item) change(item)
    })
  }

  return {
    load: () => exclusive(() => undefined, false),
    add(fields: SignedFields, userId: string, localDateTime: string): Promise<QueuedPunch> {
      return exclusive((current) => {
        const sequence = current.sequence + 1
        const hash = bytesToHex(
          sha256(
            new TextEncoder().encode(`${current.lastHash}|${sequence}|${canonicalPunch(fields)}`),
          ),
        )
        const item: QueuedPunch = {
          fields,
          userId,
          localDateTime,
          queuedAt: new Date().toISOString(),
          sequence,
          previousHash: current.lastHash,
          hash,
          status: 'PENDING',
          attempts: 0,
        }
        current.sequence = sequence
        current.lastHash = hash
        current.items.push(item)
        return item
      })
    },
    remove: (eventId: string) =>
      exclusive((current) => {
        current.items = current.items.filter((item) => item.fields.eventId !== eventId)
      }),
    recordFailure: (eventId: string) =>
      update(eventId, (item) => {
        item.attempts += 1
      }),
    reject: (eventId: string, message: string) =>
      update(eventId, (item) => {
        item.attempts += 1
        item.status = 'REJECTED'
        item.lastError = message
      }),
    dismiss: (eventId: string) =>
      exclusive((current) => {
        current.items = current.items.filter(
          (item) => !(item.fields.eventId === eventId && item.status === 'REJECTED'),
        )
      }),
    items: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
