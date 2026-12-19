import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it } from 'vitest'
import { adminUser, json, renderWithAuth, tokens } from '@/test/render'
import { routes } from '../router'

beforeAll(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia
})

async function signIn(path: string) {
  const rendered = renderWithAuth(routes, path)
  rendered.fetchMock
    .mockResolvedValueOnce(json(tokens()))
    .mockResolvedValueOnce(json(adminUser))
    .mockResolvedValue(json({}))
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('CPF ou matrícula'), '52998224725')
  await user.type(screen.getByLabelText('Senha'), 'Senha@Forte123')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
  return { ...rendered, user }
}

describe('AppLayout', () => {
  it('shows the dashboard with navigation after signing in', async () => {
    await signIn('/')

    expect(await screen.findByText('Funcionários ativos')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Funcionários' })).toHaveAttribute(
      'href',
      '/funcionarios',
    )
    expect(screen.getByText('Marcações offline')).toBeInTheDocument()
  })

  it('shows planned modules with their delivery', async () => {
    const { user } = await signIn('/')

    await user.click(await screen.findByRole('link', { name: 'Jornadas' }))

    expect(
      await screen.findByRole('heading', { name: 'Jornadas' }, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(screen.getByText('Entrega M9')).toBeInTheDocument()
  })

  it('shows a not found page for unknown paths', async () => {
    await signIn('/inexistente')

    expect(await screen.findByText('Página não encontrada')).toBeInTheDocument()
  })

  it('signs out from the user menu', async () => {
    const { user, session } = await signIn('/')

    await user.click(await screen.findByRole('button', { name: 'Menu do usuário' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Sair' }))

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(session.refreshToken).toBeNull()
  })
})
