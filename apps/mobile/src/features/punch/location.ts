import * as Location from 'expo-location'
import { readCurrentPosition } from './current-position'

export type CapturedLocation =
  | {
      status: 'GRANTED'
      latitude: number
      longitude: number
      accuracyMeters: number | undefined
      mocked: boolean
    }
  | { status: 'DENIED' | 'UNAVAILABLE'; mocked: false }

const TIMEOUT_MS = 12_000

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Location timeout')), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

export async function captureLocation(): Promise<CapturedLocation> {
  const permission = await Location.requestForegroundPermissionsAsync()
  if (permission.status !== Location.PermissionStatus.GRANTED) {
    return { status: 'DENIED', mocked: false }
  }
  try {
    const position = await withTimeout(readCurrentPosition(), TIMEOUT_MS)
    return { status: 'GRANTED', ...position }
  } catch {
    return { status: 'UNAVAILABLE', mocked: false }
  }
}
