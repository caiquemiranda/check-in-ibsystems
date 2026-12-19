import { useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { Button } from '@/components/button'
import { EmptyState } from '@/components/empty-state'
import { Notice } from '@/components/notice'
import { Screen } from '@/components/screen'
import { groupByDay } from '@/features/punch/group-by-day'
import { PunchDetails } from '@/features/punch/punch-details'
import { PunchListItem } from '@/features/punch/punch-list-item'
import { usePunchSync } from '@/features/punch/punch-sync'
import { type Punch, useMyPunches } from '@/features/punch/queries'
import { queuedLocationLabel } from '@/features/punch/queued-confirmation'
import { useNow } from '@/hooks/use-now'
import { punchDayLabel, punchTime } from '@/lib/format'
import { colors, radius, spacing, typography } from '@/theme'

export default function HistoryScreen() {
  const now = useNow()
  const punches = useMyPunches()
  const sync = usePunchSync()
  const waiting = [...sync.rejected, ...sync.pending]
  const [selected, setSelected] = useState<Punch>()
  const days = groupByDay(punches.data ?? [], now)

  return (
    <Screen
      title="Histórico"
      refreshing={punches.isRefetching}
      onRefresh={() => void punches.refetch()}
    >
      <Text style={styles.period}>Últimos 30 dias</Text>

      {waiting.length > 0 && (
        <View style={styles.day}>
          <View style={styles.dayHeader}>
            <Text style={styles.dayLabel} accessibilityRole="header">
              Aguardando envio
            </Text>
            <Text style={styles.dayCount}>
              {waiting.length} {waiting.length === 1 ? 'marcação' : 'marcações'}
            </Text>
          </View>
          <View style={styles.list}>
            {waiting.map((item, index) => (
              <View
                key={item.fields.eventId}
                style={[styles.pending, index > 0 && styles.separator]}
              >
                <View style={styles.pendingText}>
                  <Text style={styles.pendingTime}>
                    {punchDayLabel(item.localDateTime, now)} · {punchTime(item.localDateTime)}
                  </Text>
                  <Text
                    style={[
                      styles.pendingStatus,
                      item.status === 'REJECTED' && styles.pendingRejected,
                    ]}
                  >
                    {item.status === 'REJECTED'
                      ? `Recusada: ${item.lastError ?? ''}`
                      : `Salva no aparelho · ${queuedLocationLabel(item)}`}
                  </Text>
                </View>
                {item.status === 'REJECTED' && (
                  <Button
                    title="Descartar"
                    variant="secondary"
                    onPress={() => void sync.queue.dismiss(item.fields.eventId)}
                  />
                )}
              </View>
            ))}
          </View>
          {sync.pending.length > 0 && (
            <Button
              title={sync.syncing ? 'Enviando…' : 'Enviar agora'}
              variant="secondary"
              loading={sync.syncing}
              disabled={sync.syncing}
              onPress={() => void sync.syncNow()}
            />
          )}
        </View>
      )}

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
  pending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  pendingText: { flex: 1, gap: spacing.xs },
  pendingTime: { ...typography.body, fontWeight: '600', color: colors.text },
  pendingStatus: { ...typography.caption, color: colors.warning },
  pendingRejected: { color: colors.danger },
})
