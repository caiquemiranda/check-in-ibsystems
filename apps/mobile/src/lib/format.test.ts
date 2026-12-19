import {
  firstName,
  formatClock,
  formatDistance,
  formatLongDate,
  greeting,
  maskCpf,
  punchDayLabel,
  punchTime,
} from './format'

describe('format', () => {
  it.each([
    [6, 'Bom dia'],
    [11, 'Bom dia'],
    [12, 'Boa tarde'],
    [17, 'Boa tarde'],
    [18, 'Boa noite'],
    [23, 'Boa noite'],
  ])('greets at %i hours with %s', (hour, expected) => {
    expect(greeting(hour)).toBe(expected)
  })

  it('extracts the first name', () => {
    expect(firstName('  Carlos Alberto Souza ')).toBe('Carlos')
    expect(firstName(undefined)).toBe('')
  })

  it('formats the date in portuguese with a capital letter', () => {
    expect(formatLongDate(new Date(2026, 11, 17, 8))).toBe('Quinta-feira, 17 de dezembro')
  })

  it('formats the clock with seconds', () => {
    expect(formatClock(new Date(2026, 11, 17, 7, 58, 32))).toBe('07:58:32')
  })

  it('masks the cpf keeping only the middle digits', () => {
    expect(maskCpf('11144477735')).toBe('***.444.777-**')
    expect(maskCpf('123')).toBe('—')
  })
})

describe('punch formatting', () => {
  const today = new Date(2026, 11, 17, 9, 0, 0)

  it('reads the local time of a punch', () => {
    expect(punchTime('2026-12-17T07:58:32')).toBe('07:58:32')
    expect(punchTime(undefined)).toBe('—')
  })

  it('labels the day relative to today', () => {
    expect(punchDayLabel('2026-12-17T07:58:32', today)).toBe('Hoje')
    expect(punchDayLabel('2026-12-16T17:03:00', today)).toBe('Ontem')
    expect(punchDayLabel('2026-12-14T08:00:00', today)).toBe('Segunda-feira, 14 de dezembro')
  })

  it('formats distances in meters or kilometers', () => {
    expect(formatDistance(54.9)).toBe('55 m')
    expect(formatDistance(1830.4)).toBe('1,8 km')
    expect(formatDistance(undefined)).toBe('')
  })
})
