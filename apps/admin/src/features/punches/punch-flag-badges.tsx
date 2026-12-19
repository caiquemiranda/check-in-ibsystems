import { Badge } from '@/components/ui/badge'
import { punchFlagLabels } from './punch-flags'
import type { Punch } from './queries'

export function PunchFlagBadges({ punch }: { punch: Punch }) {
  const flags = punch.flags ?? []
  if (flags.length === 0) {
    return <span className="text-muted-foreground">—</span>
  }
  return (
    <div className="flex flex-wrap gap-1">
      {flags.map((flag) => (
        <Badge
          key={flag}
          variant="outline"
          className="border-amber-300 bg-amber-50 text-amber-800"
          title={punchFlagLabels[flag].description}
        >
          {punchFlagLabels[flag].short}
        </Badge>
      ))}
    </div>
  )
}
