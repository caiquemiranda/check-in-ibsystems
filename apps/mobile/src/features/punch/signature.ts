import { ed25519 } from '@noble/curves/ed25519.js'
import { toBase64 } from '@/lib/device/base64'

export type SignedFields = {
  eventId: string
  deviceId: string
  capturedAt: string
  trustedTime?: string
  offline: boolean
  locationStatus: string
  latitude?: number
  longitude?: number
  accuracyMeters?: number
  mockLocation: boolean
}

const VERSION = 'v1'

function plainDigits(value: number): { negative: boolean; integer: string; fraction: string } {
  const [mantissa = '0', exponentPart] = Math.abs(value).toString().split('e')
  const exponent = exponentPart ? Number(exponentPart) : 0
  const [intPart = '0', fracPart = ''] = mantissa.split('.')
  let digits = intPart + fracPart
  let point = intPart.length + exponent
  if (point < 0) {
    digits = '0'.repeat(-point) + digits
    point = 0
  }
  if (point > digits.length) {
    digits = digits + '0'.repeat(point - digits.length)
  }
  return {
    negative: value < 0 || Object.is(value, -0),
    integer: digits.slice(0, point) || '0',
    fraction: digits.slice(point),
  }
}

export function decimal(value: number | undefined, scale: number): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return ''
  const { negative, integer, fraction } = plainDigits(value)
  const padded = (fraction + '0'.repeat(scale + 1)).slice(0, scale + 1)
  let kept = BigInt(integer + padded.slice(0, scale))
  if (Number(padded[scale]) >= 5) kept += 1n
  const text = kept.toString().padStart(scale + 1, '0')
  const result =
    scale === 0 ? text : `${text.slice(0, text.length - scale)}.${text.slice(text.length - scale)}`
  return negative && kept !== 0n ? `-${result}` : result
}

function millis(iso: string | undefined): string {
  return iso ? String(Date.parse(iso)) : ''
}

export function canonicalPunch(fields: SignedFields): string {
  return [
    VERSION,
    fields.eventId,
    fields.deviceId,
    millis(fields.capturedAt),
    millis(fields.trustedTime),
    fields.offline ? '1' : '0',
    fields.locationStatus,
    decimal(fields.latitude, 6),
    decimal(fields.longitude, 6),
    decimal(fields.accuracyMeters, 1),
    fields.mockLocation ? '1' : '0',
  ].join('|')
}

export function signPunch(fields: SignedFields, secretKey: Uint8Array): string {
  const message = new TextEncoder().encode(canonicalPunch(fields))
  return toBase64(ed25519.sign(message, secretKey))
}
