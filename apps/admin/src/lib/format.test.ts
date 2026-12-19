import { describe, expect, it } from 'vitest'
import { initials } from './format'

describe('initials', () => {
  it.each([
    ['Ana Maria Costa', 'AC'],
    ['carlos', 'C'],
    ['  Maria   Lima ', 'ML'],
    ['', '?'],
    [undefined, '?'],
  ])('returns initials for %s', (name, expected) => {
    expect(initials(name)).toBe(expected)
  })
})
