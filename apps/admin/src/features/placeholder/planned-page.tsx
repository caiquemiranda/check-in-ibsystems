import { ConstructionIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

type PlannedPageProps = {
  title: string
  milestone: string
}

export function PlannedPage({ title, milestone }: PlannedPageProps) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
        <ConstructionIcon className="size-8 text-muted-foreground" aria-hidden />
        <p className="text-muted-foreground">Este módulo está em desenvolvimento.</p>
        <Badge variant="secondary">Entrega {milestone}</Badge>
      </div>
    </div>
  )
}
