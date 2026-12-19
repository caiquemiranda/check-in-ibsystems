import {
  ClipboardListIcon,
  CoffeeIcon,
  InfoIcon,
  LogInIcon,
  MapPinOffIcon,
  ShieldAlertIcon,
  UserXIcon,
  UsersIcon,
} from 'lucide-react'
import { useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/features/auth/auth-context'

const indicators = [
  { label: 'Funcionários ativos', icon: UsersIcon },
  { label: 'Entrada registrada', icon: LogInIcon },
  { label: 'Sem marcação de entrada', icon: UserXIcon },
  { label: 'Em intervalo', icon: CoffeeIcon },
  { label: 'Registros fora do local', icon: MapPinOffIcon },
  { label: 'Ocorrências para análise', icon: ShieldAlertIcon },
  { label: 'Solicitações de ajuste', icon: ClipboardListIcon },
]

function greeting(hour: number): string {
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

export function DashboardPage() {
  const { user } = useAuth()
  const [now] = useState(() => new Date())
  const firstName = user?.name?.split(' ')[0]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {greeting(now.getHours())}, {firstName}!
        </h1>
        <p className="text-muted-foreground first-letter:uppercase">{dateFormatter.format(now)}</p>
      </div>

      <section aria-label="Indicadores do dia" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {indicators.map((indicator) => (
          <Card key={indicator.label}>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {indicator.label}
              </CardTitle>
              <indicator.icon className="size-4 text-brand-deep" aria-hidden />
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums" aria-label="Sem dados">
                —
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      <Alert>
        <InfoIcon />
        <AlertTitle>Marcações offline</AlertTitle>
        <AlertDescription>
          Marcações feitas em aparelhos sem conexão só aparecem aqui depois que o aparelho
          sincronizar com o servidor.
        </AlertDescription>
      </Alert>
    </div>
  )
}
