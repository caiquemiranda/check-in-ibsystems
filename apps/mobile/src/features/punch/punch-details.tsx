import Ionicons from '@expo/vector-icons/Ionicons'
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { Notice } from '@/components/notice'
import { StatusRow } from '@/components/status-row'
import { useNow } from '@/hooks/use-now'
import { punchDayLabel, punchTime } from '@/lib/format'
import { colors, spacing, typography } from '@/theme'
import { flagMessages, locationSummary } from './punch-status'
import type { Punch } from './queries'

type PunchDetailsProps = {
  punch: Punch | undefined
  onClose: () => void
  variant?: 'confirmation' | 'details'
}

export function PunchDetails({ punch, onClose, variant = 'confirmation' }: PunchDetailsProps) {
  return (
    <Modal
      visible={Boolean(punch)}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      {punch && <DetailsContent punch={punch} onClose={onClose} variant={variant} />}
    </Modal>
  )
}

function DetailsContent({
  punch,
  onClose,
  variant,
}: {
  punch: Punch
  onClose: () => void
  variant: 'confirmation' | 'details'
}) {
  const now = useNow()
  const location = locationSummary(punch)
  const messages = flagMessages(punch)

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.icon}>
            <Ionicons
              name={variant === 'confirmation' ? 'checkmark' : 'time-outline'}
              size={variant === 'confirmation' ? 40 : 32}
              color={colors.onPrimary}
            />
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {variant === 'confirmation' ? 'Ponto registrado' : 'Marcação'}
          </Text>
          <Text style={styles.day}>{punchDayLabel(punch.localDateTime ?? '', now)}</Text>
          <Text
            style={styles.time}
            accessibilityLabel={`Horário ${punchTime(punch.localDateTime)}`}
          >
            {punchTime(punch.localDateTime)}
          </Text>
        </View>

        <Card>
          <StatusRow label="NSR" value={String(punch.nsr ?? '—')} />
          <StatusRow label="Local" value={location.label} />
          <StatusRow label="Localização" value={location.detail} tone={location.tone} />
          <StatusRow label="Sincronização" value="Confirmada pelo servidor" tone="success" />
          {variant === 'details' && punch.hash && (
            <StatusRow label="Código de integridade" value={`${punch.hash.slice(0, 12)}…`} />
          )}
        </Card>

        {messages.length > 0 && (
          <Notice
            tone="warning"
            title="Marcação registrada com observações"
            message={`${messages.join(' ')} Ela será analisada pela administração, sem prejuízo do seu registro.`}
          />
        )}

        <Button title={variant === 'confirmation' ? 'Concluir' : 'Fechar'} onPress={onClose} />
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: spacing.lg, flexGrow: 1, justifyContent: 'center' },
  header: { alignItems: 'center', gap: spacing.xs },
  icon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { ...typography.title, color: colors.text },
  day: { ...typography.subtitle, color: colors.textMuted },
  time: {
    fontSize: 44,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
})
