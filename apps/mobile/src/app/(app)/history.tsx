import { EmptyState } from '@/components/empty-state'
import { Screen } from '@/components/screen'

export default function HistoryScreen() {
  return (
    <Screen title="Histórico">
      <EmptyState
        icon="list-outline"
        title="Nenhuma marcação"
        message="Suas marcações aparecerão aqui, com data, horário, local e situação da sincronização."
      />
    </Screen>
  )
}
