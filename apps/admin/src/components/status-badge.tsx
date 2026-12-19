import { Badge } from '@/components/ui/badge'

type StatusBadgeProps = {
  status: 'ACTIVE' | 'INACTIVE' | undefined
  feminine?: boolean
}

export function StatusBadge({ status, feminine = false }: StatusBadgeProps) {
  const suffix = feminine ? 'a' : 'o'
  return status === 'ACTIVE' ? (
    <Badge className="bg-accent text-brand-deep">Ativ{suffix}</Badge>
  ) : (
    <Badge variant="secondary">Inativ{suffix}</Badge>
  )
}
