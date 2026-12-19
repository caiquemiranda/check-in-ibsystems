import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App'

describe('App', () => {
  it('starts on the login page when there is no session', async () => {
    window.sessionStorage.clear()

    render(<App />)

    expect(
      await screen.findByRole('heading', { name: 'Painel administrativo' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'IBSystems' })).toBeInTheDocument()
  })
})
