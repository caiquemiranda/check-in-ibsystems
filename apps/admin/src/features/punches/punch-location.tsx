import { formatDistance } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Punch } from './queries'

export function PunchLocation({ punch }: { punch: Punch }) {
  if (punch.locationStatus !== 'GRANTED') {
    return <span className="text-amber-700">Sem localização</span>
  }
  if (punch.insideGeofence == null) {
    return <span className="text-muted-foreground">Não verificada</span>
  }
  return (
    <span className={cn(punch.insideGeofence ? 'text-emerald-700' : 'text-amber-700')}>
      {punch.insideGeofence ? 'Dentro' : 'Fora'} · {formatDistance(punch.distanceMeters)}
    </span>
  )
}
