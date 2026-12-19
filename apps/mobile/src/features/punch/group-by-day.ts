import { punchDayKey, punchDayLabel } from '@/lib/format'
import type { Punch } from './queries'

export type PunchDay = {
  key: string
  label: string
  punches: Punch[]
}

export function groupByDay(punches: Punch[], today: Date): PunchDay[] {
  const days = new Map<string, PunchDay>()
  for (const punch of punches) {
    if (!punch.localDateTime) continue
    const key = punchDayKey(punch.localDateTime)
    let day = days.get(key)
    if (!day) {
      day = { key, label: punchDayLabel(punch.localDateTime, today), punches: [] }
      days.set(key, day)
    }
    day.punches.push(punch)
  }
  return [...days.values()].sort((a, b) => b.key.localeCompare(a.key))
}
