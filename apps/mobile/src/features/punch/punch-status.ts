import { formatDistance } from '@/lib/format'
import type { Punch } from './queries'

export type PunchTone = 'success' | 'warning' | 'neutral'

export type PunchLocationSummary = {
  label: string
  detail: string
  tone: PunchTone
}

const FLAG_MESSAGES: Record<string, string> = {
  OUTSIDE_GEOFENCE: 'Registrada fora da área do local de trabalho.',
  NO_ASSIGNMENT: 'Você não tem local de trabalho vinculado para hoje.',
  NO_LOCATION: 'Registrada sem localização.',
  LOW_ACCURACY: 'A localização tinha baixa precisão.',
  MOCK_LOCATION: 'O aparelho informou localização simulada.',
  UNVERIFIED_DEVICE: 'Este aparelho ainda aguarda confirmação do administrador.',
  CLOCK_DIVERGENCE: 'O horário do aparelho está diferente do horário oficial.',
}

export function flagMessages(punch: Punch): string[] {
  return (punch.flags ?? []).map((flag) => FLAG_MESSAGES[flag] ?? flag)
}

export function locationSummary(punch: Punch): PunchLocationSummary {
  const place = punch.workLocationName ?? 'Sem local vinculado'
  if (punch.locationStatus !== 'GRANTED') {
    return { label: place, detail: 'Sem localização', tone: 'warning' }
  }
  if (punch.insideGeofence === true) {
    return {
      label: place,
      detail: `Dentro do local · ${formatDistance(punch.distanceMeters)}`,
      tone: 'success',
    }
  }
  if (punch.insideGeofence === false) {
    return {
      label: place,
      detail: `Fora do local · ${formatDistance(punch.distanceMeters)}`,
      tone: 'warning',
    }
  }
  return { label: place, detail: 'Local não verificado', tone: 'neutral' }
}
