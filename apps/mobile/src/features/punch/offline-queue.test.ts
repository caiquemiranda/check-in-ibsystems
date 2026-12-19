import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex } from '@noble/hashes/utils.js'
import { createPunchQueue } from './offline-queue'
import { canonicalPunch, type SignedFields } from './signature'

jest.mock('expo-crypto', () => ({
  getRandomBytes: (length: number) => Uint8Array.from({ length }, (_, index) => index),
}))

function fields(eventId: string): SignedFields {
  return {
    eventId,
    deviceId: 'd1',
    capturedAt: '2026-12-19T11:00:00.000Z',
    offline: false,
    locationStatus: 'GRANTED',
    latitude: -12.9378,
    longitude: -38.4321,
    accuracyMeters: 14,
    mockLocation: false,
  }
}

describe('punch queue', () => {
  it('persists punches encrypted and restores them after a restart', async () => {
    const queue = createPunchQueue()
    await queue.add(fields('e1'), 'u1', '2026-12-19T08:00:00')
    await queue.add(fields('e2'), 'u1', '2026-12-19T12:00:00')

    const restarted = createPunchQueue()
    await restarted.load()

    expect(restarted.items().map((item) => item.fields.eventId)).toEqual(['e1', 'e2'])
    expect(restarted.items().map((item) => item.sequence)).toEqual([1, 2])
  })

  it('chains each punch to the previous one', async () => {
    const queue = createPunchQueue()
    const first = await queue.add(fields('e1'), 'u1', '2026-12-19T08:00:00')
    const second = await queue.add(fields('e2'), 'u1', '2026-12-19T12:00:00')

    expect(first.previousHash).toBe('0'.repeat(64))
    expect(second.previousHash).toBe(first.hash)
    expect(second.hash).toBe(
      bytesToHex(
        sha256(new TextEncoder().encode(`${first.hash}|2|${canonicalPunch(fields('e2'))}`)),
      ),
    )
  })

  it('keeps the sequence after removing sent punches', async () => {
    const queue = createPunchQueue()
    await queue.add(fields('e1'), 'u1', '2026-12-19T08:00:00')
    await queue.remove('e1')

    const next = await queue.add(fields('e2'), 'u1', '2026-12-19T12:00:00')

    expect(next.sequence).toBe(2)
    expect(queue.items()).toHaveLength(1)
  })

  it('serializes concurrent changes', async () => {
    const queue = createPunchQueue()

    await Promise.all(
      Array.from({ length: 5 }, (_, index) =>
        queue.add(fields(`e${index}`), 'u1', '2026-12-19T08:00:00'),
      ),
    )

    expect(queue.items().map((item) => item.sequence)).toEqual([1, 2, 3, 4, 5])
  })

  it('records failures and rejections and notifies listeners', async () => {
    const queue = createPunchQueue()
    const listener = jest.fn()
    queue.subscribe(listener)
    await queue.add(fields('e1'), 'u1', '2026-12-19T08:00:00')

    await queue.recordFailure('e1')
    await queue.reject('e1', 'Aparelho revogado.')

    expect(queue.items()[0]).toMatchObject({
      status: 'REJECTED',
      attempts: 2,
      lastError: 'Aparelho revogado.',
    })
    expect(listener).toHaveBeenCalledTimes(4)

    await queue.dismiss('e1')
    expect(queue.items()).toHaveLength(0)
  })
})
