export function initials(name: string | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : ''
  return (first + last).toUpperCase() || '?'
}

function mask(
  value: string | null | undefined,
  length: number,
  pattern: RegExp,
  replacement: string,
) {
  if (!value || value.length !== length) {
    return value ?? ''
  }
  return value.replace(pattern, replacement)
}

export function formatCpf(value: string | null | undefined): string {
  return mask(value, 11, /^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
}

export function formatCnpj(value: string | null | undefined): string {
  return mask(value, 14, /^(\w{2})(\w{3})(\w{3})(\w{4})(\d{2})$/, '$1.$2.$3/$4-$5')
}

export function formatPis(value: string | null | undefined): string {
  return mask(value, 11, /^(\d{3})(\d{5})(\d{2})(\d)$/, '$1.$2.$3-$4')
}

export function formatPostalCode(value: string | null | undefined): string {
  return mask(value, 8, /^(\d{5})(\d{3})$/, '$1-$2')
}

export function formatDate(value: string | null | undefined): string {
  if (!value) {
    return ''
  }
  const [year, month, day] = value.split('-')
  return `${day}/${month}/${year}`
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '')
}

export function formatCoordinates(
  latitude: number | undefined,
  longitude: number | undefined,
): string {
  if (latitude === undefined || longitude === undefined) return '—'
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
}

export function formatDistance(meters: number | undefined): string {
  if (meters === undefined) return '—'
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`
}

export function formatPeriod(from: string | undefined, until: string | undefined): string {
  return `${formatDate(from)} – ${until ? formatDate(until) : 'sem término'}`
}

export function parseDecimal(value: string): number {
  return Number(value.trim().replace(',', '.'))
}

export function todayIso(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}
