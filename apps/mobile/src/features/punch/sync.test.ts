import { ed25519 } from '@noble/curves/ed25519.js'
import { createApiClient } from '@/lib/api/client'
import { SessionStore } from '@/lib/auth/session'
import { memoryTokenVault } from '@/lib/auth/token-vault'
import { fromBase64 } from '@/lib/device/base64'
import { json } from '@/test/render'
import { createPunchQueue } from './offline-queue'
import { canonicalPunch, type SignedFields } from './signature'
import { syncQueue } from './sync'

jest.mock('expo-crypto', () => ({
  getRandomBytes: (length: number) => Uint8Array.from({ length }, (_, index) => index),
}))

const secretKey = new Uint8Array(32).fill(7)

function fields(eventId: string): SignedFields {
  return {
    eventId,
    deviceId: 'd1',
    capturedAt: '2026-12-19T11:00:00.000Z',
    trustedTime: '2026-12-19T11:00:02.000Z',
    offline: false,
    locationStatus: 'GRANTED',
    latitude: -12.9378,
    longitude: -38.4321,
    accuracyMeters: 14,
    mockLocation: false,
  }
}

async function setup(...responses: (Response | Error)[]) {
  const fetchMock = jest.fn()
  for (const response of responses) {
    if (response instanceof Error) fetchMock.mockRejectedValueOnce(response)
    else fetchMock.mockResolvedValueOnce(response)
  }
  const api = createApiClient(
    new SessionStore(memoryTokenVault()),
    'https://api.example.test',
    fetchMock as typeof fetch,
  )
  const queue = createPunchQueue()
  await queue.add(fields('e1'), 'u1', '2026-12-19T08:00:00')
  await queue.add(fields('e2'), 'u1', '2026-12-19T12:00:00')
  return { api, queue, fetchMock }
}

async function sentBody(fetchMock: jest.Mock, index: number) {
  const [input, init] = fetchMock.mock.calls[index]
  const request = input instanceof Request ? input : new Request(String(input), init)
  return request.json()
}

describe('syncQueue', () => {
  it('sends pending punches as offline, signed again, and removes them', async () => {
    const { api, queue, fetchMock } = await setup(
      json({ id: 'p1', nsr: 1 }, 201),
      json({ id: 'p2', nsr: 2 }, 201),
    )

    const result = await syncQueue(api, queue, 'u1', secretKey)

    expect(result.sent.map((punch) => punch.id)).toEqual(['p1', 'p2'])
    expect(queue.items()).toHaveLength(0)
    const { signature, ...signed } = await sentBody(fetchMock, 0)
    expect(signed).toMatchObject({
      eventId: 'e1',
      offline: true,
      trustedTime: '2026-12-19T11:00:02.000Z',
    })
    expect(
      ed25519.verify(
        fromBase64(signature),
        new TextEncoder().encode(canonicalPunch(signed)),
        ed25519.getPublicKey(secretKey),
      ),
    ).toBe(true)
  })

  it('stops at the first network failure and keeps the remaining punches', async () => {
    const { api, queue, fetchMock } = await setup(
      json({ id: 'p1', nsr: 1 }, 201),
      new TypeError('Network request failed'),
    )

    const result = await syncQueue(api, queue, 'u1', secretKey)

    expect(result).toMatchObject({ interrupted: true, rejected: 0 })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(queue.items()).toEqual([
      expect.objectContaining({
        status: 'PENDING',
        attempts: 1,
        fields: expect.objectContaining({ eventId: 'e2' }),
      }),
    ])
  })

  it('keeps punches for a later attempt when the server is unavailable', async () => {
    const { api, queue, fetchMock } = await setup(json({ title: 'Erro' }, 503))

    const result = await syncQueue(api, queue, 'u1', secretKey)

    expect(result.interrupted).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(queue.items().map((item) => item.status)).toEqual(['PENDING', 'PENDING'])
  })

  it('marks punches the server refuses and continues with the next', async () => {
    const { api, queue } = await setup(
      json({ code: 'device_revoked', detail: 'Este aparelho foi revogado.' }, 422),
      json({ id: 'p2', nsr: 2 }, 201),
    )

    const result = await syncQueue(api, queue, 'u1', secretKey)

    expect(result).toMatchObject({ rejected: 1, interrupted: false })
    expect(queue.items()).toEqual([
      expect.objectContaining({ status: 'REJECTED', lastError: 'Este aparelho foi revogado.' }),
    ])
  })

  it('only sends punches of the signed-in employee', async () => {
    const { api, queue, fetchMock } = await setup()

    const result = await syncQueue(api, queue, 'another-user', secretKey)

    expect(result.sent).toHaveLength(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
