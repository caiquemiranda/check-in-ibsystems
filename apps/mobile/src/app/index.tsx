import { Image, StyleSheet, Text, View } from 'react-native'
import { colors, spacing, typography } from '@/theme'

export default function WelcomeScreen() {
  return (
    <View style={styles.container}>
      <Image
        source={require('../../assets/logo.png')}
        style={styles.logo}
        resizeMode="contain"
        accessibilityLabel="IBSystems"
      />
      <Text style={styles.title}>Check-in IBSystems</Text>
      <Text style={styles.subtitle}>Registro de ponto eletrônico</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.xl,
  },
  logo: { width: 200, height: 40, marginBottom: spacing.lg },
  title: { ...typography.title, color: colors.text },
  subtitle: { ...typography.subtitle, color: colors.textMuted },
})
