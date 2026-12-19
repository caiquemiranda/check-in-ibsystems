import { StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Button } from '@/components/button'
import { useAuth } from '@/features/auth/auth-context'
import { colors, spacing, typography } from '@/theme'

export default function HomeScreen() {
  const { user, logout } = useAuth()

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <Text style={styles.title}>Olá, {user?.name?.split(' ')[0]}!</Text>
        <Button title="Sair" variant="secondary" onPress={() => void logout()} />
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.lg },
  title: { ...typography.title, color: colors.text, textAlign: 'center' },
})
