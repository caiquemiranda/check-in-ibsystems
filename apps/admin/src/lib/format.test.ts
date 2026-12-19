import { describe, expect, it } from 'vitest'
import {
  formatCnpj,
  formatCoordinates,
  formatDistance,
  formatPeriod,
  parseDecimal,
  formatCpf,
  formatDate,
  formatPis,
  formatPostalCode,
  initials,
  onlyDigits,
} from './format'

describe('initials', () => {
  it('uses the first and last names', () => {
    expect(initials('Ana Maria Costa')).toBe('AC')
  })

  it('handles a single name', () => {
    expect(initials('Ana')).toBe('A')
  })

  it('falls back when the name is missing', () => {
    expect(initials(undefined)).toBe('?')
  })
})

describe('document formatting', () => {
  it('formats cpf, cnpj, pis and postal code', () => {
    expect(formatCpf('52998224725')).toBe('529.982.247-25')
    expect(formatCnpj('11222333000181')).toBe('11.222.333/0001-81')
    expect(formatCnpj('12ABC34501DE35')).toBe('12.ABC.345/01DE-35')
    expect(formatPis('12045678905')).toBe('120.45678.90-5')
    expect(formatPostalCode('41500300')).toBe('41500-300')
  })

  it('keeps unexpected values unchanged', () => {
    expect(formatCpf('123')).toBe('123')
    expect(formatCnpj(null)).toBe('')
  })

  it('formats iso dates and strips punctuation', () => {
    expect(formatDate('2026-03-02')).toBe('02/03/2026')
    expect(formatDate(null)).toBe('')
    expect(onlyDigits('529.982.247-25')).toBe('52998224725')
  })

  it('formats coordinates, distances and periods', () => {
    expect(formatCoordinates(-12.937, -38.4318)).toBe('-12.937000, -38.431800')
    expect(formatCoordinates(undefined, 1)).toBe('—')
    expect(formatDistance(42.6)).toBe('43 m')
    expect(formatDistance(1830.4)).toBe('1,8 km')
    expect(formatPeriod('2026-01-05', undefined)).toBe('05/01/2026 – sem término')
    expect(formatPeriod('2026-01-05', '2026-06-30')).toBe('05/01/2026 – 30/06/2026')
  })

  it('parses decimals written with a comma', () => {
    expect(parseDecimal(' -12,95 ')).toBe(-12.95)
    expect(parseDecimal('abc')).toBeNaN()
  })
})
