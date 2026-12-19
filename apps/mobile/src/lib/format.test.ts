import { firstName, formatClock, formatLongDate, greeting, maskCpf } from './format'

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
