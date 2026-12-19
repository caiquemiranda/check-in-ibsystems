import { useNetworkState } from 'expo-network'
import { Image, StyleSheet, Text, View } from 'react-native'
import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { Notice } from '@/components/notice'
import { Screen } from '@/components/screen'
import { StatusRow } from '@/components/status-row'
import { useAuth } from '@/features/auth/auth-context'
import { type RegisteredDevice, useDevice } from '@/features/device/use-device'
import { captureLocation } from '@/features/punch/location'
import { PunchDetails } from '@/features/punch/punch-details'
import { usePunchSync } from '@/features/punch/punch-sync'
import { locationSummary } from '@/features/punch/punch-status'
import { useMyPunches, useRegisterPunch } from '@/features/punch/queries'
import { QueuedConfirmation } from '@/features/punch/queued-confirmation'
import { useNow } from '@/hooks/use-now'
import {
  firstName,
  formatClock,
  formatLongDate,
  greeting,
  punchDayLabel,
  punchTime,
} from '@/lib/format'
import { colors, spacing, typography } from '@/theme'

function syncLabel(pending: number, syncing: boolean): string {
  if (syncing) return 'Enviando marcações…'
  if (pending === 0) return 'Nenhum registro pendente'
  return pending === 1 ? '1 marcação aguardando envio' : `${pending} marcações aguardando envio`
}

function deviceStatus(device: RegisteredDevice | undefined, failed: boolean) {
  if (failed) return { value: 'Não vinculado', tone: 'warning' as const }
  if (!device) return { value: 'Verificando…', tone: 'neutral' as const }
  if (device.status === 'ACTIVE') return { value: 'Confirmado', tone: 'success' as const }
  if (device.status === 'PENDING')
    return { value: 'Aguardando confirmação', tone: 'warning' as const }
  return { value: 'Revogado', tone: 'warning' as const }
}

export default function HomeScreen() {
  const { user, offline } = useAuth()
  const now = useNow()
  const network = useNetworkState()
  const online = !offline && (network.isInternetReachable ?? network.isConnected ?? true)
  const device = useDevice()
  const punches = useMyPunches()
  const register = useRegisterPunch()
  const sync = usePunchSync()

  const lastPunch = punches.data?.[0]
  const revoked = device.data?.status === 'REVOKED'
  const deviceInfo = deviceStatus(device.data, device.isError)

  function registerPunch() {
    if (!device.data?.id || register.isPending) return
    register.mutate({ deviceId: device.data.id, online, location: captureLocation })
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Image
          source={require('../../../assets/logo.png')}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="IBSystems"
        />
        <Text style={styles.greeting} accessibilityRole="header">
          {greeting(now.getHours())}, {firstName(user?.name)}!
        </Text>
        <Text style={styles.date}>{formatLongDate(now)}</Text>
      </View>

      <Card style={styles.clockCard}>
        <Text
          style={styles.clock}
          accessibilityLabel={`Horário atual ${formatClock(now)}`}
          accessibilityRole="timer"
        >
          {formatClock(now)}
        </Text>
        <View style={styles.divider} />
        <StatusRow
          label="Conexão"
          value={online ? 'Online' : 'Sem conexão'}
          tone={online ? 'success' : 'warning'}
        />
        <StatusRow label="Aparelho" value={deviceInfo.value} tone={deviceInfo.tone} />
        <StatusRow label="Localização" value="Capturada ao registrar" />
      </Card>

      {offline && (
        <Notice
          tone="warning"
          title="Modo offline"
          message="Sem conexão com o servidor. Você pode registrar o ponto: a marcação fica salva neste aparelho e é enviada quando a conexão voltar."
        />
      )}
      {device.data?.status === 'PENDING' && (
        <Notice
          tone="warning"
          title="Aparelho aguardando confirmação"
          message="Você pode registrar o ponto normalmente. As marcações deste aparelho ficam sinalizadas até o administrador confirmar o vínculo."
        />
      )}
      {revoked && (
        <Notice
          tone="danger"
          title="Aparelho revogado"
          message="Este aparelho não pode mais registrar o ponto. Procure o administrador."
        />
      )}
      {device.isError && (
        <Notice
          tone="danger"
          message="Não foi possível vincular este aparelho. Verifique a conexão e tente novamente."
        />
      )}
      {register.isError && <Notice tone="danger" message={register.error.message} />}

      <View style={styles.action}>
        <Button
          title={register.isPending ? 'REGISTRANDO…' : 'REGISTRAR PONTO'}
          size="large"
          loading={register.isPending}
          disabled={!device.data || revoked}
          onPress={registerPunch}
        />
        {device.isError && (
          <Button
            title="Tentar novamente"
            variant="secondary"
            onPress={() => void device.refetch()}
          />
        )}
      </View>

      <Card>
        <StatusRow
          label="Última marcação"
          value={
            lastPunch?.localDateTime
              ? `${punchDayLabel(lastPunch.localDateTime, now)} às ${punchTime(lastPunch.localDateTime)}`
              : 'Nenhuma marcação'
          }
        />
        {lastPunch && (
          <StatusRow
            label="Local"
            value={locationSummary(lastPunch).label}
            tone={locationSummary(lastPunch).tone}
          />
        )}
        <StatusRow
          label="Sincronização"
          value={syncLabel(sync.pending.length, sync.syncing)}
          tone={sync.pending.length > 0 ? 'warning' : 'success'}
        />
        {sync.pending.length > 0 && (
          <Button
            title={sync.syncing ? 'Enviando…' : 'Enviar agora'}
            variant="secondary"
            loading={sync.syncing}
            disabled={sync.syncing}
            onPress={() => void sync.syncNow()}
          />
        )}
      </Card>

      {sync.rejected.length > 0 && (
        <Notice
          tone="danger"
          title="Marcação recusada pelo servidor"
          message={`${sync.rejected[0]!.lastError ?? ''} Confira no histórico e procure o administrador.`}
        />
      )}

      <PunchDetails
        punch={register.data?.kind === 'recorded' ? register.data.punch : undefined}
        onClose={() => register.reset()}
      />
      <QueuedConfirmation
        item={register.data?.kind === 'queued' ? register.data.item : undefined}
        onClose={() => register.reset()}
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: { gap: spacing.xs },
  logo: { width: 120, height: 24, marginBottom: spacing.md },
  greeting: { ...typography.title, color: colors.text },
  date: { ...typography.subtitle, color: colors.textMuted },
  clockCard: { alignItems: 'stretch' },
  clock: {
    fontSize: 48,
    fontWeight: '700',
    color: colors.text,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    letterSpacing: 1,
  },
  divider: { height: 1, backgroundColor: colors.border },
  action: { gap: spacing.sm },
})
