import { StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/button'
import { colors, spacing, typography } from '@/theme'
import { useAuth } from './auth-context'

export function ServiceUnavailable() {
  const { retry, logout } = useAuth()

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          Sem conexão com o servidor
        </Text>
        <Text style={styles.message}>
          Não foi possível confirmar sua sessão. Verifique a conexão do aparelho e tente novamente.
        </Text>
        <Button title="Tentar novamente" onPress={retry} />
        <Button title="Sair" variant="secondary" onPress={() => void logout()} />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.lg },
  title: { ...typography.title, color: colors.text, textAlign: 'center' },
  message: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
})
