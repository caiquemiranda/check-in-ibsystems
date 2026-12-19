import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { Punch } from './queries'
import { riskLevelLabels, riskLevelStyles } from './risk-labels'

export function RiskBadge({ punch }: { punch: Punch }) {
  const level = punch.riskLevel ?? 'NORMAL'
  return (
    <Badge
      className={cn('tabular-nums', riskLevelStyles[level])}
      aria-label={`Risco ${punch.riskScore ?? 0} pontos, ${riskLevelLabels[level]}`}
    >
      {punch.riskScore ?? 0} · {riskLevelLabels[level]}
    </Badge>
  )
}

export function ReviewBadge({ punch }: { punch: Punch }) {
  if (!punch.review?.decision) {
    return <Badge variant="outline">Pendente</Badge>
  }
  return punch.review.decision === 'IRREGULAR' ? (
    <Badge variant="destructive">Irregular</Badge>
  ) : (
    <Badge className="bg-emerald-100 text-emerald-900">Legítima</Badge>
  )
}
