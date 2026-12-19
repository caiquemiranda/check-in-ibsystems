const longDate = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

const clock = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

export function greeting(hour: number): string {
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function firstName(name: string | undefined): string {
  return name?.trim().split(/\s+/)[0] ?? ''
}

export function formatLongDate(date: Date): string {
  const text = longDate.format(date)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function formatClock(date: Date): string {
  return clock.format(date)
}

export function maskCpf(cpf: string | undefined): string {
  const digits = (cpf ?? '').replace(/\D/g, '')
  if (digits.length !== 11) return '—'
  return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`
}

function localParts(localDateTime: string) {
  const [date = '', time = ''] = localDateTime.split('T')
  const [year, month, day] = date.split('-').map(Number)
  return { year: year ?? 0, month: month ?? 1, day: day ?? 1, time: time.slice(0, 8) }
}

export function punchTime(localDateTime: string | undefined): string {
  return localDateTime ? localParts(localDateTime).time : '—'
}

export function punchDayKey(localDateTime: string): string {
  return localDateTime.slice(0, 10)
}

export function punchDayLabel(localDateTime: string, today: Date): string {
  const { year, month, day } = localParts(localDateTime)
  const date = new Date(year, month - 1, day)
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const days = Math.round((start.getTime() - date.getTime()) / 86_400_000)
  if (days === 0) return 'Hoje'
  if (days === 1) return 'Ontem'
  return formatLongDate(date)
}

export function formatDistance(meters: number | undefined): string {
  if (meters === undefined) return ''
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`
}

export function localDateTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  )
}
