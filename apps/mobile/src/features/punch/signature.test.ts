import { ed25519 } from '@noble/curves/ed25519.js'
import { fromBase64 } from '@/lib/device/base64'
import { canonicalPunch, decimal, signPunch, type SignedFields } from './signature'

const vector: SignedFields = {
  eventId: '0d6c3f9e-1111-4222-8333-444455556666',
  deviceId: '9b2f4c1a-7e3d-4b8a-9c6f-1a2b3c4d5e6f',
  capturedAt: '2026-12-17T10:58:30.123Z',
  trustedTime: '2026-12-17T10:58:31.500Z',
  offline: true,
  locationStatus: 'GRANTED',
  latitude: -12.93781234,
  longitude: -38.4321,
  accuracyMeters: 14.25,
  mockLocation: false,
}

const FIXED_SECRET_KEY = Uint8Array.from({ length: 32 }, (_, index) => index)

describe('canonicalPunch', () => {
  it('matches the message the server verifies', () => {
    expect(canonicalPunch(vector)).toBe(
      'v1|0d6c3f9e-1111-4222-8333-444455556666|9b2f4c1a-7e3d-4b8a-9c6f-1a2b3c4d5e6f' +
        '|1797505110123|1797505111500|1|GRANTED|-12.937812|-38.432100|14.3|0',
    )
  })

  it('leaves absent values empty', () => {
    expect(
      canonicalPunch({
        eventId: vector.eventId,
        deviceId: vector.deviceId,
        capturedAt: '2026-12-17T10:58:30Z',
        offline: false,
        locationStatus: 'DENIED',
        mockLocation: true,
      }),
    ).toBe(
      'v1|0d6c3f9e-1111-4222-8333-444455556666|9b2f4c1a-7e3d-4b8a-9c6f-1a2b3c4d5e6f' +
        '|1797505110000||0|DENIED||||1',
    )
  })
})

describe('decimal', () => {
  it.each([
    [1.005, 2, '1.01'],
    [-1.005, 2, '-1.01'],
    [14.25, 1, '14.3'],
    [-38.4321, 6, '-38.432100'],
    [-12.9999995, 6, '-13.000000'],
    [0.0000004, 6, '0.000000'],
    [-0.0000004, 6, '0.000000'],
    [1e-7, 6, '0.000000'],
    [5e-7, 6, '0.000001'],
    [12, 1, '12.0'],
    [0, 6, '0.000000'],
  ])('rounds %p to %p places half up as %p', (value, scale, expected) => {
    expect(decimal(value, scale)).toBe(expected)
  })
})

describe('signPunch', () => {
  it('signs the canonical message with the device key', () => {
    const signature = signPunch(vector, FIXED_SECRET_KEY)
    const message = new TextEncoder().encode(canonicalPunch(vector))

    expect(
      ed25519.verify(fromBase64(signature), message, ed25519.getPublicKey(FIXED_SECRET_KEY)),
    ).toBe(true)
  })

  it('produces the deterministic signature checked by the server tests', () => {
    expect(signPunch(vector, FIXED_SECRET_KEY)).toBe(
      'OaWPHau9H7XoWfr3wMLFIGiLbp3oESRocvF2/4pfvLHD2f6E+8wX17B/Yk2QG5Hix6QwyuKFX5xpAsrxkwSRCQ==',
    )
  })
})
