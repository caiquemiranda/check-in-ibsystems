import { StyleSheet, Text, View } from 'react-native'
import { colors, radius, spacing, typography } from '@/theme'

const tones = {
  danger: { background: colors.dangerSurface, border: colors.danger, text: colors.danger },
  warning: { background: colors.warningSurface, border: colors.warning, text: colors.warning },
  info: { background: colors.accent, border: colors.primary, text: colors.onAccent },
} as const

type NoticeProps = {
  message: string
  title?: string
  tone?: keyof typeof tones
}

export function Notice({ message, title, tone = 'info' }: NoticeProps) {
  const palette = tones[tone]
  return (
    <View
      accessibilityRole={tone === 'danger' ? 'alert' : undefined}
      style={[
        styles.container,
        { backgroundColor: palette.background, borderColor: palette.border },
      ]}
    >
      {title && <Text style={[styles.title, { color: palette.text }]}>{title}</Text>}
      <Text style={[styles.message, { color: palette.text }]}>{message}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  title: { ...typography.label },
  message: { ...typography.caption, lineHeight: 18 },
})
