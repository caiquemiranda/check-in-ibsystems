import * as Location from 'expo-location'

export type Position = {
  latitude: number
  longitude: number
  accuracyMeters: number | undefined
  mocked: boolean
}

export async function readCurrentPosition(): Promise<Position> {
  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracyMeters: position.coords.accuracy ?? undefined,
    mocked: position.mocked ?? false,
  }
}
