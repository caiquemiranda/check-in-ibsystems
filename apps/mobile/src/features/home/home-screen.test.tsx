import { onlineManager } from '@tanstack/react-query'
import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import * as LocalAuthentication from 'expo-local-authentication'
import * as Location from 'expo-location'
import { ed25519 } from '@noble/curves/ed25519.js'
import HomeScreen from '@/app/(app)/index'
import { deviceCache } from '@/features/device/use-device'
import { canonicalPunch } from '@/features/punch/signature'
import { trustedClock } from '@/lib/clock/trusted-clock'
import { fromBase64 } from '@/lib/device/base64'
import { secureValue } from '@/lib/storage/secure-value'
import ProfileScreen from '@/app/(app)/profile'
import { employee, json, renderWithAuth, signedInRoutes } from '@/test/render'

jest.mock('expo-network', () => ({
  useNetworkState: () => ({ isConnected: true, isInternetReachable: true }),
}))

jest.mock('expo-location', () => ({
  PermissionStatus: { GRANTED: 'granted', DENIED: 'denied' },
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
}))

jest.mock('expo-crypto', () => ({
  randomUUID: () => '0d6c3f9e-1111-4222-8333-444455556666',
  getRandomBytes: (size: number) => new Uint8Array(size),
}))

jest.mock('expo-device', () => ({ modelName: 'Pixel 8' }))

jest.mock('@/lib/device/identity', () => ({
  loadDeviceIdentity: async () => ({
    installationId: 'install-1',
    publicKey: 'cHVibGljLWtleS1wdWJsaWMta2V5LXB1YmxpYy1rZXk=',
    secretKey: new Uint8Array(32),
  }),
}))

const device = { id: 'd1', employeeId: 'f1', platform: 'IOS', status: 'ACTIVE' }

const punch = {
  id: 'p1',
  nsr: 12,
  localDateTime: '2026-12-17T07:58:32',
  timeZone: 'America/Bahia',
  locationStatus: 'GRANTED',
  workLocationName: 'Casa de máquinas',
  insideGeofence: true,
  distanceMeters: 54.9,
  flags: [],
}

const mocked = Location as jest.Mocked<typeof Location>
const mockedAuth = LocalAuthentication as jest.Mocked<typeof LocalAuthentication>

function grantLocation() {
  mocked.requestForegroundPermissionsAsync.mockResolvedValue({
    status: 'granted',
  } as Location.LocationPermissionResponse)
  mocked.getCurrentPositionAsync.mockResolvedValue({
    coords: { latitude: -12.9378, longitude: -38.4321, accuracy: 14 },
    mocked: false,
  } as unknown as Location.LocationObject)
}

describe('HomeScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.useFakeTimers({ now: new Date(2026, 11, 17, 7, 58, 32) })
    grantLocation()
  })

  afterEach(() => {
    jest.useRealTimers()
    trustedClock.reset()
    onlineManager.setOnline(true)
  })

  it('greets the employee and shows the device and last punch', async () => {
    const options = signedInRoutes({
      'POST /api/v1/devices': () => json(device),
      'GET /api/v1/punches/mine': () => json([{ ...punch, localDateTime: '2026-12-16T17:03:00' }]),
    })
    await renderWithAuth(<HomeScreen />, options)

    expect(await screen.findByText('Bom dia, Carlos!')).toBeOnTheScreen()
    expect(screen.getByText('Quinta-feira, 17 de dezembro')).toBeOnTheScreen()
    expect(screen.getByText('07:58:32')).toBeOnTheScreen()
    expect(await screen.findByText('Confirmado')).toBeOnTheScreen()
    expect(await screen.findByText('Ontem às 17:03:00')).toBeOnTheScreen()

    const registration = options.requests().find((request) => request.url.endsWith('/devices'))!
    expect(await registration.json()).toMatchObject({
      installationId: 'install-1',
      platform: 'IOS',
      model: 'Pixel 8',
    })
  })

  it('registers a punch with the location and shows the confirmation', async () => {
    const options = signedInRoutes({
      'POST /api/v1/devices': () => json(device),
      'GET /api/v1/punches/mine': () => json([]),
      'POST /api/v1/punches': () => json(punch, 201),
    })
    await renderWithAuth(<HomeScreen />, options)

    await screen.findByText('Confirmado')
    await fireEvent.press(screen.getByRole('button', { name: 'REGISTRAR PONTO' }))

    expect(await screen.findByText('Ponto registrado')).toBeOnTheScreen()
    expect(screen.getByLabelText('Horário 07:58:32')).toBeOnTheScreen()
    expect(screen.getByText('12')).toBeOnTheScreen()
    expect(screen.getByText('Dentro do local · 55 m')).toBeOnTheScreen()

    const sent = options.requests().find((request) => request.url.endsWith('/punches'))!
    const body = await sent.json()
    expect(body).toMatchObject({
      eventId: '0d6c3f9e-1111-4222-8333-444455556666',
      deviceId: 'd1',
      locationStatus: 'GRANTED',
      latitude: -12.9378,
      longitude: -38.4321,
      accuracyMeters: 14,
      mockLocation: false,
      offline: false,
    })
    const { signature, ...signed } = body
    expect(
      ed25519.verify(
        fromBase64(signature),
        new TextEncoder().encode(canonicalPunch(signed)),
        ed25519.getPublicKey(new Uint8Array(32)),
      ),
    ).toBe(true)

    await fireEvent.press(screen.getByRole('button', { name: 'Concluir' }))
    await waitFor(() => expect(screen.queryByText('Ponto registrado')).not.toBeOnTheScreen())
    expect(await screen.findByText('Hoje às 07:58:32')).toBeOnTheScreen()
  })

  it('sends the calibrated server time with the punch', async () => {
    trustedClock.calibrate('2026-12-17T10:50:00.000Z', performance.now(), performance.now())
    const options = signedInRoutes({
      'POST /api/v1/devices': () => json(device),
      'GET /api/v1/punches/mine': () => json([]),
      'POST /api/v1/punches': () => json(punch, 201),
    })
    await renderWithAuth(<HomeScreen />, options)

    await screen.findByText('Confirmado')
    await fireEvent.press(screen.getByRole('button', { name: 'REGISTRAR PONTO' }))
    await screen.findByText('Ponto registrado')

    const sent = options.requests().find((request) => request.url.endsWith('/punches'))!
    expect((await sent.json()).trustedTime).toMatch(/^2026-12-17T10:50:/)
  })

  it('registers without location when permission is denied and explains the flag', async () => {
    mocked.requestForegroundPermissionsAsync.mockResolvedValue({
      status: 'denied',
    } as Location.LocationPermissionResponse)
    const options = signedInRoutes({
      'POST /api/v1/devices': () => json(device),
      'GET /api/v1/punches/mine': () => json([]),
      'POST /api/v1/punches': () =>
        json(
          {
            ...punch,
            locationStatus: 'DENIED',
            insideGeofence: undefined,
            distanceMeters: undefined,
            flags: ['NO_LOCATION'],
          },
          201,
        ),
    })
    await renderWithAuth(<HomeScreen />, options)

    await screen.findByText('Confirmado')
    await fireEvent.press(screen.getByRole('button', { name: 'REGISTRAR PONTO' }))

    expect(await screen.findByText('Marcação registrada com observações')).toBeOnTheScreen()
    expect(screen.getByText(/Registrada sem localização\./)).toBeOnTheScreen()
    const sent = await options
      .requests()
      .find((request) => request.url.endsWith('/punches'))!
      .json()
    expect(sent.locationStatus).toBe('DENIED')
    expect(sent).not.toHaveProperty('latitude')
    expect(mocked.getCurrentPositionAsync).not.toHaveBeenCalled()
  })

  it('warns about a pending device and blocks a revoked one', async () => {
    await renderWithAuth(
      <HomeScreen />,
      signedInRoutes({
        'POST /api/v1/devices': () => json({ ...device, status: 'PENDING' }),
        'GET /api/v1/punches/mine': () => json([]),
      }),
    )
    expect(await screen.findByText('Aparelho aguardando confirmação')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'REGISTRAR PONTO' })).toBeEnabled()

    await screen.unmount()
    await renderWithAuth(
      <HomeScreen />,
      signedInRoutes({
        'POST /api/v1/devices': () => json({ ...device, status: 'REVOKED' }),
        'GET /api/v1/punches/mine': () => json([]),
      }),
    )
    expect(await screen.findByText('Aparelho revogado')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'REGISTRAR PONTO' })).toBeDisabled()
  })

  it('shows the server message when the punch is refused', async () => {
    await renderWithAuth(
      <HomeScreen />,
      signedInRoutes({
        'POST /api/v1/devices': () => json(device),
        'GET /api/v1/punches/mine': () => json([]),
        'POST /api/v1/punches': () =>
          json(
            {
              status: 422,
              code: 'device_revoked',
              detail: 'Este aparelho foi revogado. Procure o administrador.',
            },
            422,
          ),
      }),
    )

    await screen.findByText('Confirmado')
    await fireEvent.press(screen.getByRole('button', { name: 'REGISTRAR PONTO' }))

    expect(
      await screen.findByText('Este aparelho foi revogado. Procure o administrador.'),
    ).toBeOnTheScreen()
    expect(screen.queryByText('Ponto registrado')).not.toBeOnTheScreen()
  })

  it('asks for the employee identity before registering', async () => {
    mockedAuth.getEnrolledLevelAsync.mockResolvedValue(
      LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG,
    )
    mockedAuth.authenticateAsync.mockResolvedValueOnce({ success: false, error: 'user_cancel' })
    const options = signedInRoutes({
      'POST /api/v1/devices': () => json(device),
      'GET /api/v1/punches/mine': () => json([]),
      'POST /api/v1/punches': () => json(punch, 201),
    })
    await renderWithAuth(<HomeScreen />, options)

    await screen.findByText('Confirmado')
    await fireEvent.press(screen.getByRole('button', { name: 'REGISTRAR PONTO' }))

    expect(
      await screen.findByText(
        'Registro cancelado. Confirme sua identidade para registrar o ponto.',
      ),
    ).toBeOnTheScreen()
    expect(options.requests().some((request) => request.url.endsWith('/punches'))).toBe(false)

    mockedAuth.authenticateAsync.mockResolvedValueOnce({ success: true })
    await fireEvent.press(screen.getByRole('button', { name: 'REGISTRAR PONTO' }))

    expect(await screen.findByText('Ponto registrado')).toBeOnTheScreen()
    expect(mockedAuth.authenticateAsync).toHaveBeenCalledTimes(2)
    mockedAuth.getEnrolledLevelAsync.mockResolvedValue(LocalAuthentication.SecurityLevel.NONE)
  })

  it('saves the punch on the device when offline', async () => {
    jest.useRealTimers()
    onlineManager.setOnline(false)
    await secureValue('checkin.profile').write(JSON.stringify(employee))
    await deviceCache(employee.id).write(JSON.stringify(device))
    const { fetchMock } = await renderWithAuth(<HomeScreen />, {
      storedRefreshToken: 'refresh-0',
      responses: (mock) => mock.mockRejectedValue(new TypeError('Network request failed')),
    })

    await screen.findByText('Modo offline')
    const callsBefore = fetchMock.mock.calls.length
    await fireEvent.press(screen.getByRole('button', { name: 'REGISTRAR PONTO' }))

    expect(await screen.findByText('Ponto salvo no aparelho')).toBeOnTheScreen()
    expect(screen.getByText('Capturada · precisão 14 m')).toBeOnTheScreen()
    expect(screen.getByText('Aguardando conexão')).toBeOnTheScreen()
    expect(
      fetchMock.mock.calls
        .slice(callsBefore)
        .some(([input]) =>
          String(input instanceof Request ? input.url : input).endsWith('/punches'),
        ),
    ).toBe(false)

    await fireEvent.press(screen.getByRole('button', { name: 'Concluir' }))
    expect(await screen.findByText('1 marcação aguardando envio')).toBeOnTheScreen()
  })

  it('keeps the punch when the connection drops and sends it later', async () => {
    let available = false
    const options = signedInRoutes({
      'POST /api/v1/devices': () => json(device),
      'GET /api/v1/punches/mine': () => json([]),
      'POST /api/v1/punches': () => {
        if (!available) throw new TypeError('Network request failed')
        return json({ ...punch, flags: ['OFFLINE'] }, 201)
      },
    })
    await renderWithAuth(<HomeScreen />, options)

    await screen.findByText('Confirmado')
    await fireEvent.press(screen.getByRole('button', { name: 'REGISTRAR PONTO' }))
    expect(await screen.findByText('Ponto salvo no aparelho')).toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('button', { name: 'Concluir' }))

    available = true
    await fireEvent.press(await screen.findByRole('button', { name: 'Enviar agora' }))

    expect(await screen.findByText('Nenhum registro pendente')).toBeOnTheScreen()
    const sent = options
      .requests()
      .filter((request) => request.method === 'POST' && request.url.endsWith('/punches'))
    const bodies = await Promise.all(sent.map((request) => request.json()))
    expect(bodies.map((body) => body.offline)).toEqual([false, true])
    expect(new Set(bodies.map((body) => body.eventId)).size).toBe(1)
  })
})

describe('ProfileScreen', () => {
  it('opens offline with the saved profile and device', async () => {
    await secureValue('checkin.profile').write(JSON.stringify(employee))
    await deviceCache(employee.id).write(JSON.stringify(device))
    await renderWithAuth(<HomeScreen />, {
      storedRefreshToken: 'refresh-0',
      responses: (fetchMock) =>
        fetchMock.mockRejectedValue(new TypeError('Network request failed')),
    })

    expect(await screen.findByText('Modo offline')).toBeOnTheScreen()
    expect(await screen.findByText('Confirmado')).toBeOnTheScreen()
    expect(screen.getByText('Sem conexão')).toBeOnTheScreen()
    expect(screen.getByRole('button', { name: 'REGISTRAR PONTO' })).toBeEnabled()
  })

  it('shows employee data with a masked cpf', async () => {
    await renderWithAuth(<ProfileScreen />, signedInRoutes({}))

    expect(await screen.findByText(employee.name)).toBeOnTheScreen()
    expect(screen.getByText('***.982.247-**')).toBeOnTheScreen()
    expect(screen.getByText('1001')).toBeOnTheScreen()
    expect(await screen.findByText('Sem bloqueio de tela')).toBeOnTheScreen()
    expect(
      screen.getByText(
        'Ative o bloqueio de tela ou a biometria do aparelho para que cada registro de ponto seja confirmado por você.',
      ),
    ).toBeOnTheScreen()
  })
})
