import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import LoginScreen from '@/app/login'
import { employee, json, renderWithAuth, tokens } from '@/test/render'
import { useAuth } from './auth-context'

function NavigatorGate() {
  const { status } = useAuth()
  return status === 'restoring' || status === 'authenticated' ? null : <LoginScreen />
}

async function fillAndSubmit(identifier: string, password: string) {
  await fireEvent.changeText(screen.getByLabelText('CPF ou matrícula'), identifier)
  await fireEvent.changeText(screen.getByLabelText('Senha'), password)
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }))
}

describe('LoginScreen', () => {
  it('validates required fields', async () => {
    await renderWithAuth(<LoginScreen />)

    await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('Informe o CPF ou a matrícula.')).toBeOnTheScreen()
    expect(screen.getByText('Informe a senha.')).toBeOnTheScreen()
  })

  it('starts a session for employees', async () => {
    const { fetchMock, session } = await renderWithAuth(<LoginScreen />)
    fetchMock.mockResolvedValueOnce(json(tokens())).mockResolvedValueOnce(json(employee))

    await fillAndSubmit('529.982.247-25', 'Senha@Forte123')

    await waitFor(() => expect(session.accessToken).toBe('access-1'))
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen()
  })

  it('shows a generic message for invalid credentials', async () => {
    const { fetchMock } = await renderWithAuth(<NavigatorGate />)
    fetchMock.mockResolvedValueOnce(json({ code: 'invalid_credentials' }, 401))

    await fillAndSubmit('52998224725', 'errada')

    expect(await screen.findByText('CPF, matrícula ou senha incorretos.')).toBeOnTheScreen()
  })

  it('denies access to users without the employee role', async () => {
    const { fetchMock, session } = await renderWithAuth(<NavigatorGate />)
    fetchMock
      .mockResolvedValueOnce(json(tokens()))
      .mockResolvedValueOnce(json({ ...employee, roles: ['ADMIN'] }))

    await fillAndSubmit('52998224725', 'Senha@Forte123')

    expect(
      await screen.findByText('Seu perfil não tem acesso ao registro de ponto.'),
    ).toBeOnTheScreen()
    expect(session.refreshToken).toBeNull()
  })

  it('reports when the server cannot be reached', async () => {
    const { fetchMock } = await renderWithAuth(<LoginScreen />)
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'))

    await fillAndSubmit('52998224725', 'Senha@Forte123')

    expect(await screen.findByText(/Não foi possível conectar ao servidor/)).toBeOnTheScreen()
  })
})
