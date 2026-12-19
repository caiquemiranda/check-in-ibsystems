import { ActivityIndicator, Pressable, type PressableProps, StyleSheet, Text } from 'react-native'
import { colors, radius, spacing } from '@/theme'

type ButtonProps = Omit<PressableProps, 'children'> & {
  title: string
  variant?: 'primary' | 'secondary'
  size?: 'default' | 'large'
  loading?: boolean
}

export function Button({
  title,
  variant = 'primary',
  size = 'default',
  loading = false,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const inactive = disabled || loading
  const primary = variant === 'primary'

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      style={(state) => [
        styles.base,
        size === 'large' && styles.large,
        primary ? styles.primary : styles.secondary,
        state.pressed && (primary ? styles.primaryPressed : styles.secondaryPressed),
        inactive && styles.inactive,
        typeof style === 'function' ? style(state) : style,
      ]}
      {...props}
    >
      {loading && <ActivityIndicator color={primary ? colors.onPrimary : colors.primary} />}
      <Text
        style={[
          styles.label,
          size === 'large' && styles.largeLabel,
          !primary && styles.secondaryLabel,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  large: { minHeight: 64, borderRadius: radius.lg },
  primary: { backgroundColor: colors.primary },
  primaryPressed: { backgroundColor: colors.primaryPressed },
  secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  secondaryPressed: { backgroundColor: colors.accent },
  inactive: { opacity: 0.6 },
  label: { color: colors.onPrimary, fontSize: 16, fontWeight: '600' },
  largeLabel: { fontSize: 18, fontWeight: '700', letterSpacing: 0.5 },
  secondaryLabel: { color: colors.text },
})
