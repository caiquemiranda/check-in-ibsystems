import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { adminUser, json, renderWithAuth, tokens } from '@/test/render'
import { LoginPage } from './login-page'
import { RequireAuth } from './require-auth'

const routes = [
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [{ path: '/', element: <p>Área restrita</p> }],
  },
]

async function fillAndSubmit(identifier: string, password: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('CPF ou matrícula'), identifier)
  await user.type(screen.getByLabelText('Senha'), password)
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
}

describe('LoginPage', () => {
  it('redirects anonymous users to the login page', () => {
    renderWithAuth(routes, '/')

    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument()
  })

  it('validates required fields', async () => {
    const user = userEvent.setup()
    renderWithAuth(routes, '/login')

    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('Informe o CPF ou a matrícula.')).toBeInTheDocument()
    expect(screen.getByText('Informe a senha.')).toBeInTheDocument()
  })

  it('signs in and returns to the requested page', async () => {
    const { fetchMock, session } = renderWithAuth(routes, '/')
    fetchMock.mockResolvedValueOnce(json(tokens())).mockResolvedValueOnce(json(adminUser))

    await fillAndSubmit('529.982.247-25', 'Senha@Forte123')

    expect(await screen.findByText('Área restrita')).toBeInTheDocument()
    expect(session.accessToken).toBe('access-1')
  })

  it('shows a generic message for invalid credentials', async () => {
    const { fetchMock } = renderWithAuth(routes, '/login')
    fetchMock.mockResolvedValueOnce(json({ code: 'invalid_credentials' }, 401))

    await fillAndSubmit('52998224725', 'errada')

    expect(await screen.findByText('CPF, matrícula ou senha incorretos.')).toBeInTheDocument()
  })

  it('denies access to employees without a panel role', async () => {
    const { fetchMock, session } = renderWithAuth(routes, '/login')
    fetchMock
      .mockResolvedValueOnce(json(tokens()))
      .mockResolvedValueOnce(json({ ...adminUser, roles: ['EMPLOYEE'] }))

    await fillAndSubmit('52998224725', 'Senha@Forte123')

    expect(
      await screen.findByText('Seu perfil não tem acesso ao painel administrativo.'),
    ).toBeInTheDocument()
    await waitFor(() => expect(session.refreshToken).toBeNull())
  })
})
