import Ionicons from '@expo/vector-icons/Ionicons'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { punchTime } from '@/lib/format'
import { colors, radius, spacing, typography } from '@/theme'
import { locationSummary } from './punch-status'
import type { Punch } from './queries'

const toneColors = {
  success: colors.success,
  warning: colors.warning,
  neutral: colors.textMuted,
} as const

type PunchListItemProps = {
  punch: Punch
  onPress: () => void
}

export function PunchListItem({ punch, onPress }: PunchListItemProps) {
  const time = punchTime(punch.localDateTime)
  const location = locationSummary(punch)
  const flagged = (punch.flags ?? []).length > 0

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Marcação às ${time}, ${location.label}, ${location.detail}${flagged ? ', com observações' : ''}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Text style={styles.time}>{time}</Text>
      <View style={styles.body}>
        <Text style={styles.place} numberOfLines={1}>
          {location.label}
        </Text>
        <View style={styles.detail}>
          <View style={[styles.dot, { backgroundColor: toneColors[location.tone] }]} />
          <Text style={styles.detailText} numberOfLines={1}>
            {location.detail}
          </Text>
        </View>
      </View>
      {flagged && (
        <View style={styles.flag}>
          <Ionicons name="alert" size={14} color={colors.warning} />
        </View>
      )}
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  pressed: { backgroundColor: colors.accent },
  time: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
    minWidth: 76,
  },
  body: { flex: 1, gap: 2 },
  place: { ...typography.label, color: colors.text },
  detail: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  dot: { width: 6, height: 6, borderRadius: 3 },
  detailText: { ...typography.caption, color: colors.textMuted, flexShrink: 1 },
  flag: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.warningSurface,
    borderRadius: radius.full,
  },
})
