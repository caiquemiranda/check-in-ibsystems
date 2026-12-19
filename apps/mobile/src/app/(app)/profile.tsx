import * as Application from 'expo-application'
import Constants from 'expo-constants'
import { StyleSheet, Text, View } from 'react-native'
import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { Screen } from '@/components/screen'
import { useAuth } from '@/features/auth/auth-context'
import { maskCpf } from '@/lib/format'
import { colors, spacing, typography } from '@/theme'

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  )
}

export default function ProfileScreen() {
  const { user, logout } = useAuth()
  const version = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '—'

  return (
    <Screen title="Perfil">
      <Card>
        <Field label="Nome" value={user?.name ?? '—'} />
        <Field label="CPF" value={maskCpf(user?.cpf)} />
        <Field label="Matrícula" value={user?.registration ?? '—'} />
      </Card>
      <Button title="Sair" variant="secondary" onPress={() => void logout()} />
      <Text style={styles.version}>Versão {version}</Text>
    </Screen>
  )
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { ...typography.caption, color: colors.textMuted },
  value: { ...typography.body, color: colors.text },
  version: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
})
