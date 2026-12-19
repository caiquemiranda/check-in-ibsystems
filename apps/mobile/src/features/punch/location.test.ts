import * as Location from 'expo-location'
import { captureLocation } from './location'

jest.mock('expo-location', () => ({
  PermissionStatus: { GRANTED: 'granted', DENIED: 'denied' },
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}))

const mocked = Location as jest.Mocked<typeof Location>

describe('captureLocation', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mocked.requestForegroundPermissionsAsync.mockResolvedValue({
      status: 'granted',
    } as Location.LocationPermissionResponse)
  })

  it('returns the coordinates, accuracy and mock indicator', async () => {
    mocked.getCurrentPositionAsync.mockResolvedValue({
      coords: { latitude: -12.9378, longitude: -38.4321, accuracy: 14 },
      mocked: true,
    } as unknown as Location.LocationObject)

    await expect(captureLocation()).resolves.toEqual({
      status: 'GRANTED',
      latitude: -12.9378,
      longitude: -38.4321,
      accuracyMeters: 14,
      mocked: true,
    })
  })

  it('reports a denied permission without reading the gps', async () => {
    mocked.requestForegroundPermissionsAsync.mockResolvedValue({
      status: 'denied',
    } as Location.LocationPermissionResponse)

    await expect(captureLocation()).resolves.toEqual({ status: 'DENIED', mocked: false })
    expect(mocked.getCurrentPositionAsync).not.toHaveBeenCalled()
  })

  it('falls back to unavailable when the gps fails or takes too long', async () => {
    mocked.getCurrentPositionAsync.mockRejectedValueOnce(new Error('Location services disabled'))
    await expect(captureLocation()).resolves.toEqual({ status: 'UNAVAILABLE', mocked: false })

    jest.useFakeTimers()
    mocked.getCurrentPositionAsync.mockReturnValueOnce(new Promise(() => undefined))
    const pending = captureLocation()
    await jest.advanceTimersByTimeAsync(12_000)
    await expect(pending).resolves.toEqual({ status: 'UNAVAILABLE', mocked: false })
    jest.useRealTimers()
  })
})
