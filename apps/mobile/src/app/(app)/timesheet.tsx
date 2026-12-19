import { EmptyState } from '@/components/empty-state'
import { Screen } from '@/components/screen'

export default function TimesheetScreen() {
  return (
    <Screen title="Espelho de ponto">
      <EmptyState
        icon="calendar-outline"
        title="Espelho indisponível"
        message="O espelho mensal com a jornada apurada ficará disponível após o tratamento das marcações."
      />
    </Screen>
  )
}
