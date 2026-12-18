import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('App', () => {
  it('shows the company logo', () => {
    render(<App />)

    expect(screen.getByRole('img', { name: 'IBSystems' })).toBeInTheDocument()
  })
})
