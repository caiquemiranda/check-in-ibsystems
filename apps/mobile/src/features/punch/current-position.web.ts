import type { Position } from './current-position'

export type { Position } from './current-position'

export function readCurrentPosition(): Promise<Position> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: position.coords.accuracy,
          mocked: false,
        }),
      reject,
      { enableHighAccuracy: true, maximumAge: 0 },
    )
  })
}
