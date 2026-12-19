import { screen, waitFor } from '@testing-library/react-native'
import { Text } from 'react-native'
import { secureValue } from '@/lib/storage/secure-value'
import { employee, json, renderWithAuth, tokens } from '@/test/render'
import { useAuth } from './auth-context'

function Status() {
  const { status, user, offline } = useAuth()
  return <Text>{`${status}:${user?.name ?? '-'}${offline ? ':offline' : ''}`}</Text>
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

  it('opens offline with the last known profile when the server is unreachable', async () => {
    await secureValue('checkin.profile').write(JSON.stringify(employee))
    const { session } = await renderWithAuth(<Status />, {
      storedRefreshToken: 'refresh-0',
      responses: (fetchMock) =>
        fetchMock.mockRejectedValue(new TypeError('Network request failed')),
    })

    expect(await screen.findByText('authenticated:Carlos Souza:offline')).toBeOnTheScreen()
    expect(session.refreshToken).toBe('refresh-0')
  })

  it('saves the profile when the session is confirmed online', async () => {
    await renderWithAuth(<Status />, {
      storedRefreshToken: 'refresh-0',
      responses: (fetchMock) =>
        fetchMock.mockResolvedValueOnce(json(tokens())).mockResolvedValueOnce(json(employee)),
    })

    await screen.findByText('authenticated:Carlos Souza')
    await waitFor(async () =>
      expect(JSON.parse((await secureValue('checkin.profile').read()) ?? '{}')).toMatchObject({
        name: 'Carlos Souza',
      }),
    )
  })

  it('forgets the saved profile when the session was revoked', async () => {
    await secureValue('checkin.profile').write(JSON.stringify(employee))
    await renderWithAuth(<Status />, {
      storedRefreshToken: 'refresh-0',
      responses: (fetchMock) =>
        fetchMock.mockResolvedValue(json({ code: 'invalid_refresh_token' }, 401)),
    })

    expect(await screen.findByText('anonymous:-')).toBeOnTheScreen()
    await waitFor(async () => expect(await secureValue('checkin.profile').read()).toBeNull())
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
