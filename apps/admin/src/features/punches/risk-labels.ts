import type { ReviewDecision, RiskLevel } from './queries'

export const riskLevelLabels: Record<RiskLevel, string> = {
  NORMAL: 'Normal',
  ATTENTION: 'Atenção',
  REVIEW: 'Revisão recomendada',
  PRIORITY: 'Revisão prioritária',
}

export const riskLevelStyles: Record<RiskLevel, string> = {
  NORMAL: 'bg-muted text-muted-foreground',
  ATTENTION: 'bg-amber-100 text-amber-900',
  REVIEW: 'bg-orange-100 text-orange-900',
  PRIORITY: 'bg-red-100 text-red-800',
}

export const reviewDecisionLabels: Record<ReviewDecision, string> = {
  LEGITIMATE: 'Legítima',
  IRREGULAR: 'Irregular',
}

export const REVIEWABLE_SCORE = 20
