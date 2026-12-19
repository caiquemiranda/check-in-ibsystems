import { CALIBRATION_TTL_MS, createTrustedClock } from './trusted-clock'

function fakeClocks() {
  const state = { wall: Date.parse('2026-12-19T03:00:00Z'), monotonic: 1_000 }
  const clock = createTrustedClock(
    () => state.wall,
    () => state.monotonic,
  )
  const advance = (millis: number) => {
    state.wall += millis
    state.monotonic += millis
  }
  return { state, clock, advance }
}

describe('trusted clock', () => {
  it('is unavailable until calibrated', () => {
    expect(fakeClocks().clock.now()).toBeNull()
  })

  it('follows the server time while the device clock is wrong', () => {
    const { clock, state, advance } = fakeClocks()
    state.monotonic = 1_200
    clock.calibrate('2026-12-19T03:10:00.000Z', 1_000, 1_200)

    advance(60_000)

    expect(clock.now()?.toISOString()).toBe('2026-12-19T03:11:00.100Z')
  })

  it('keeps counting while the phone sleeps', () => {
    const { clock, state } = fakeClocks()
    clock.calibrate('2026-12-19T03:00:00.000Z', 1_000, 1_000)

    state.wall += 3_600_000
    state.monotonic += 60_000

    expect(clock.now()?.toISOString()).toBe('2026-12-19T04:00:00.000Z')
  })

  it('ignores a device clock set back after calibration', () => {
    const { clock, state, advance } = fakeClocks()
    clock.calibrate('2026-12-19T03:00:00.000Z', 1_000, 1_000)

    advance(600_000)
    state.wall -= 7_200_000

    expect(clock.now()?.toISOString()).toBe('2026-12-19T03:10:00.000Z')
  })

  it('rejects slow or invalid calibrations', () => {
    const { clock } = fakeClocks()

    expect(clock.calibrate('2026-12-19T03:00:00Z', 0, 15_000)).toBe(false)
    expect(clock.calibrate('not a date', 0, 100)).toBe(false)
    expect(clock.now()).toBeNull()
  })

  it('expires the calibration after the offline window', () => {
    const { clock, advance } = fakeClocks()
    clock.calibrate('2026-12-19T03:00:00.000Z', 1_000, 1_000)

    advance(CALIBRATION_TTL_MS + 1)

    expect(clock.now()).toBeNull()
  })
})
