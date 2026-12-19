import { StyleSheet, Text, View } from 'react-native'
import { colors, spacing, typography } from '@/theme'

const tones = {
  success: colors.success,
  warning: colors.warning,
  neutral: colors.textMuted,
} as const

type StatusRowProps = {
  label: string
  value: string
  tone?: keyof typeof tones
}

export function StatusRow({ label, value, tone = 'neutral' }: StatusRowProps) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.value}>
        <View style={[styles.dot, { backgroundColor: tones[tone] }]} />
        <Text style={styles.text}>{value}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { ...typography.caption, color: colors.textMuted },
  value: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { ...typography.label, color: colors.text },
})
