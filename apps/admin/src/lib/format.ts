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
  latitude: number | null | undefined,
  longitude: number | null | undefined,
): string {
  if (latitude == null || longitude == null) return '—'
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`
}

export function formatDistance(meters: number | null | undefined): string {
  if (meters == null) return '—'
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

export function shiftIsoDate(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1))
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function formatLocalDateTime(value: string | undefined): string {
  if (!value) return '—'
  const [date = '', time = ''] = value.split('T')
  return `${formatDate(date)} ${time.slice(0, 8)}`
}

const instant = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'medium',
  timeZone: 'America/Sao_Paulo',
})

export function formatInstant(value: string | undefined): string {
  if (!value) return '—'
  return `${instant.format(new Date(value))} (Brasília)`
}

export function mapUrl(latitude: number, longitude: number): string {
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`
}
