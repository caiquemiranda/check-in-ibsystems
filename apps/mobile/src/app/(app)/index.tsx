import { useNetworkState } from 'expo-network'
import { Image, StyleSheet, Text, View } from 'react-native'
import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { Screen } from '@/components/screen'
import { StatusRow } from '@/components/status-row'
import { useAuth } from '@/features/auth/auth-context'
import { useNow } from '@/hooks/use-now'
import { firstName, formatClock, formatLongDate, greeting } from '@/lib/format'
import { colors, spacing, typography } from '@/theme'

export default function HomeScreen() {
  const { user } = useAuth()
  const now = useNow()
  const network = useNetworkState()
  const online = network.isInternetReachable ?? network.isConnected ?? true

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
        <StatusRow label="Localização" value="Verificada ao registrar" />
      </Card>

      <View style={styles.action}>
        <Button title="REGISTRAR PONTO" size="large" disabled />
        <Text style={styles.hint}>O registro de ponto será habilitado na próxima versão.</Text>
      </View>

      <Card>
        <StatusRow label="Última marcação" value="Nenhuma marcação" />
        <StatusRow label="Sincronização" value="Nenhum registro pendente" tone="success" />
      </Card>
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
  hint: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
})
