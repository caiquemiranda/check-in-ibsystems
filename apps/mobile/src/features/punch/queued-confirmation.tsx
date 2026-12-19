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
import type { QueuedPunch } from './offline-queue'

export function queuedLocationLabel(item: QueuedPunch): string {
  const { fields } = item
  if (fields.locationStatus === 'GRANTED' && fields.accuracyMeters !== undefined) {
    return `Capturada · precisão ${Math.round(fields.accuracyMeters)} m`
  }
  if (fields.locationStatus === 'DENIED') return 'Permissão negada'
  return 'Indisponível'
}

type QueuedConfirmationProps = {
  item: QueuedPunch | undefined
  onClose: () => void
}

export function QueuedConfirmation({ item, onClose }: QueuedConfirmationProps) {
  return (
    <Modal
      visible={Boolean(item)}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      {item && <Content item={item} onClose={onClose} />}
    </Modal>
  )
}

function Content({ item, onClose }: { item: QueuedPunch; onClose: () => void }) {
  const now = useNow()

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.icon}>
            <Ionicons name="cloud-offline-outline" size={36} color={colors.onPrimary} />
          </View>
          <Text style={styles.title} accessibilityRole="header">
            Ponto salvo no aparelho
          </Text>
          <Text style={styles.day}>{punchDayLabel(item.localDateTime, now)}</Text>
          <Text style={styles.time} accessibilityLabel={`Horário ${punchTime(item.localDateTime)}`}>
            {punchTime(item.localDateTime)}
          </Text>
        </View>

        <Card>
          <StatusRow label="Localização" value={queuedLocationLabel(item)} />
          <StatusRow label="Sequência local" value={String(item.sequence)} />
          <StatusRow label="Sincronização" value="Aguardando conexão" tone="warning" />
        </Card>

        <Notice
          tone="info"
          message="A marcação foi assinada e guardada com segurança neste aparelho. Ela será enviada automaticamente quando houver conexão, com o horário em que foi feita."
        />

        <Button title="Concluir" onPress={onClose} />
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
    backgroundColor: colors.warning,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: { ...typography.title, color: colors.text },
  day: { ...typography.subtitle, color: colors.textMuted },
  time: { fontSize: 44, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
})
