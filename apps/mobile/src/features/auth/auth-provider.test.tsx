import { screen } from '@testing-library/react-native'
import { Text } from 'react-native'
import { employee, json, renderWithAuth, tokens } from '@/test/render'
import { useAuth } from './auth-context'

function Status() {
  const { status, user } = useAuth()
  return <Text>{`${status}:${user?.name ?? '-'}`}</Text>
}

describe('AuthProvider', () => {
  it('is anonymous when the device has no stored session', async () => {
    await renderWithAuth(<Status />)

    expect(await screen.findByText('anonymous:-')).toBeOnTheScreen()
  })

  it('restores the session stored on the device', async () => {
    await renderWithAuth(<Status />, {
      storedRefreshToken: 'refresh-0',
      responses: (fetchMock) =>
        fetchMock.mockResolvedValueOnce(json(tokens())).mockResolvedValueOnce(json(employee)),
    })

    expect(await screen.findByText('authenticated:Carlos Souza')).toBeOnTheScreen()
  })

  it('keeps the stored session when the server is unreachable', async () => {
    const { session } = await renderWithAuth(<Status />, {
      storedRefreshToken: 'refresh-0',
      responses: (fetchMock) =>
        fetchMock.mockRejectedValue(new TypeError('Network request failed')),
    })

    expect(await screen.findByText('unavailable:-')).toBeOnTheScreen()
    expect(session.refreshToken).toBe('refresh-0')
  })

  it('signs out when the stored session was revoked', async () => {
    await renderWithAuth(<Status />, {
      storedRefreshToken: 'refresh-0',
      responses: (fetchMock) =>
        fetchMock.mockResolvedValue(json({ code: 'invalid_refresh_token' }, 401)),
    })

    expect(await screen.findByText('anonymous:-')).toBeOnTheScreen()
  })
})
