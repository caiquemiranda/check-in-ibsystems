import * as Application from 'expo-application'
import Constants from 'expo-constants'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { Notice } from '@/components/notice'
import { Screen } from '@/components/screen'
import { useAuth } from '@/features/auth/auth-context'
import { type IdentityMethod, identityMethod } from '@/features/punch/identity-check'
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

const METHOD_LABELS: Record<IdentityMethod, string> = {
  BIOMETRICS: 'Biometria do aparelho',
  DEVICE_CREDENTIAL: 'Senha do aparelho',
  NONE: 'Sem bloqueio de tela',
}

export default function ProfileScreen() {
  const { user, logout } = useAuth()
  const [method, setMethod] = useState<IdentityMethod>()

  useEffect(() => {
    let active = true
    void identityMethod().then((value) => {
      if (active) setMethod(value)
    })
    return () => {
      active = false
    }
  }, [])
  const version = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '—'

  return (
    <Screen title="Perfil">
      <Card>
        <Field label="Nome" value={user?.name ?? '—'} />
        <Field label="CPF" value={maskCpf(user?.cpf)} />
        <Field label="Matrícula" value={user?.registration ?? '—'} />
        <Field
          label="Confirmação de identidade"
          value={method ? METHOD_LABELS[method] : 'Verificando…'}
        />
      </Card>
      {method === 'NONE' && (
        <Notice
          tone="warning"
          message="Ative o bloqueio de tela ou a biometria do aparelho para que cada registro de ponto seja confirmado por você."
        />
      )}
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
