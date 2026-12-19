const MAX_ROUND_TRIP_MS = 10_000
const BACKWARD_TOLERANCE_MS = 2_000
export const CALIBRATION_TTL_MS = 48 * 60 * 60 * 1000

type Calibration = {
  serverAt: number
  wallAt: number
  monotonicAt: number
}

export type TrustedClock = {
  calibrate: (serverTime: string, sentAt: number, receivedAt: number) => boolean
  now: () => Date | null
  reset: () => void
}

export function createTrustedClock(
  wall: () => number = () => Date.now(),
  monotonic: () => number = () => performance.now(),
): TrustedClock {
  let calibration: Calibration | null = null

  return {
    calibrate(serverTime, sentAt, receivedAt) {
      const roundTrip = receivedAt - sentAt
      const server = Date.parse(serverTime)
      if (Number.isNaN(server) || roundTrip < 0 || roundTrip > MAX_ROUND_TRIP_MS) {
        return false
      }
      calibration = { serverAt: server + roundTrip / 2, wallAt: wall(), monotonicAt: receivedAt }
      return true
    },
    now() {
      if (!calibration) return null
      const monotonicElapsed = monotonic() - calibration.monotonicAt
      const wallElapsed = wall() - calibration.wallAt
      const elapsed =
        wallElapsed >= monotonicElapsed - BACKWARD_TOLERANCE_MS ? wallElapsed : monotonicElapsed
      if (elapsed > CALIBRATION_TTL_MS) return null
      return new Date(Math.round(calibration.serverAt + elapsed))
    },
    reset() {
      calibration = null
    },
  }
}

export const trustedClock = createTrustedClock()
