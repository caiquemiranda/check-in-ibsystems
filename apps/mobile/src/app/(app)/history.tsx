import { useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { Button } from '@/components/button'
import { EmptyState } from '@/components/empty-state'
import { Notice } from '@/components/notice'
import { Screen } from '@/components/screen'
import { groupByDay } from '@/features/punch/group-by-day'
import { PunchDetails } from '@/features/punch/punch-details'
import { PunchListItem } from '@/features/punch/punch-list-item'
import { type Punch, useMyPunches } from '@/features/punch/queries'
import { useNow } from '@/hooks/use-now'
import { colors, radius, spacing, typography } from '@/theme'

export default function HistoryScreen() {
  const now = useNow()
  const punches = useMyPunches()
  const [selected, setSelected] = useState<Punch>()
  const days = groupByDay(punches.data ?? [], now)

  return (
    <Screen
      title="Histórico"
      refreshing={punches.isRefetching}
      onRefresh={() => void punches.refetch()}
    >
      <Text style={styles.period}>Últimos 30 dias</Text>

      {punches.isPending && (
        <ActivityIndicator color={colors.primary} accessibilityLabel="Carregando marcações" />
      )}

      {punches.isError && (
        <View style={styles.error}>
          <Notice tone="danger" message="Não foi possível carregar suas marcações." />
          <Button
            title="Tentar novamente"
            variant="secondary"
            onPress={() => void punches.refetch()}
          />
        </View>
      )}

      {punches.isSuccess && days.length === 0 && (
        <EmptyState
          icon="list-outline"
          title="Nenhuma marcação"
          message="Suas marcações dos últimos 30 dias aparecerão aqui, com horário, local e situação."
        />
      )}

      {days.map((day) => (
        <View key={day.key} style={styles.day}>
          <View style={styles.dayHeader}>
            <Text style={styles.dayLabel} accessibilityRole="header">
              {day.label}
            </Text>
            <Text style={styles.dayCount}>
              {day.punches.length} {day.punches.length === 1 ? 'marcação' : 'marcações'}
            </Text>
          </View>
          <View style={styles.list}>
            {day.punches.map((punch, index) => (
              <View key={punch.id} style={index > 0 && styles.separator}>
                <PunchListItem punch={punch} onPress={() => setSelected(punch)} />
              </View>
            ))}
          </View>
        </View>
      ))}

      <PunchDetails punch={selected} variant="details" onClose={() => setSelected(undefined)} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  period: { ...typography.caption, color: colors.textMuted, marginTop: -spacing.md },
  error: { gap: spacing.sm },
  day: { gap: spacing.sm },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  dayLabel: { ...typography.label, color: colors.text },
  dayCount: { ...typography.caption, color: colors.textMuted },
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  separator: { borderTopWidth: 1, borderTopColor: colors.border },
})
