import { screen } from '@testing-library/react-native'
import HomeScreen from '@/app/(app)/index'
import ProfileScreen from '@/app/(app)/profile'
import { employee, json, renderWithAuth, tokens } from '@/test/render'

jest.mock('expo-network', () => ({
  useNetworkState: () => ({ isConnected: true, isInternetReachable: true }),
}))

function signedIn() {
  return {
    storedRefreshToken: 'refresh-0',
    responses: (fetchMock: jest.Mock) =>
      fetchMock.mockResolvedValueOnce(json(tokens())).mockResolvedValueOnce(json(employee)),
  }
}

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 17, 7, 58, 32) })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('greets the employee with date and clock', async () => {
    await renderWithAuth(<HomeScreen />, signedIn())

    expect(await screen.findByText('Bom dia, Carlos!')).toBeOnTheScreen()
    expect(screen.getByText('Quinta-feira, 17 de dezembro')).toBeOnTheScreen()
    expect(screen.getByText('07:58:32')).toBeOnTheScreen()
  })

  it('keeps punch registration disabled until it is available', async () => {
    await renderWithAuth(<HomeScreen />, signedIn())

    expect(await screen.findByRole('button', { name: 'REGISTRAR PONTO' })).toBeDisabled()
  })
})

describe('ProfileScreen', () => {
  it('shows employee data with a masked cpf', async () => {
    await renderWithAuth(<ProfileScreen />, signedIn())

    expect(await screen.findByText('Carlos Souza')).toBeOnTheScreen()
    expect(screen.getByText('***.982.247-**')).toBeOnTheScreen()
    expect(screen.getByText('1001')).toBeOnTheScreen()
  })
})
