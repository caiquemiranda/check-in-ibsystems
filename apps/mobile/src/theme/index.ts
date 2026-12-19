export const colors = {
  brandCyan: '#28E2DF',
  brandTeal: '#35C7AA',
  brandGreen: '#419080',
  primary: '#2A7365',
  primaryPressed: '#1F5C51',
  onPrimary: '#FFFFFF',
  accent: '#E6F7F3',
  onAccent: '#1F5C51',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#64748B',
  border: '#E2E8F0',
  danger: '#DC2626',
  dangerSurface: '#FEF2F2',
  warning: '#B45309',
  warningSurface: '#FFFBEB',
  success: '#15803D',
  successSurface: '#F0FDF4',
} as const

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const

export const typography = {
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { fontSize: 16, fontWeight: '400' },
  body: { fontSize: 16, fontWeight: '400' },
  label: { fontSize: 14, fontWeight: '600' },
  caption: { fontSize: 13, fontWeight: '400' },
} as const
