import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import HistoryScreen from '@/app/(app)/history'
import { employee, json, renderWithAuth, signedInRoutes } from '@/test/render'
import { createPunchQueue } from './offline-queue'

jest.mock('expo-crypto', () => ({
  getRandomBytes: (length: number) => Uint8Array.from({ length }, (_, index) => index),
}))

const queued = {
  deviceId: 'd1',
  offline: false,
  locationStatus: 'GRANTED',
  latitude: -12.9378,
  longitude: -38.4321,
  accuracyMeters: 14,
  mockLocation: false,
}

const base = {
  timeZone: 'America/Bahia',
  locationStatus: 'GRANTED',
  workLocationName: 'Casa de máquinas',
  insideGeofence: true,
  distanceMeters: 54.9,
  flags: [],
  hash: 'a3f09c41e2b7d5c8a3f09c41e2b7d5c8a3f09c41e2b7d5c8a3f09c41e2b7d5c8',
}

const punches = [
  { ...base, id: 'p3', nsr: 3, localDateTime: '2026-12-17T07:58:32' },
  {
    ...base,
    id: 'p2',
    nsr: 2,
    localDateTime: '2026-12-16T17:03:10',
    insideGeofence: false,
    distanceMeters: 1730,
    flags: ['OUTSIDE_GEOFENCE'],
  },
  { ...base, id: 'p1', nsr: 1, localDateTime: '2026-12-16T08:01:44' },
]

describe('HistoryScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 17, 9, 0, 0) })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('lists punches grouped by day with their location status', async () => {
    await renderWithAuth(
      <HistoryScreen />,
      signedInRoutes({ 'GET /api/v1/punches/mine': () => json(punches) }),
    )

    expect(await screen.findByText('Hoje')).toBeOnTheScreen()
    expect(screen.getByText('Ontem')).toBeOnTheScreen()
    expect(screen.getByText('1 marcação')).toBeOnTheScreen()
    expect(screen.getByText('2 marcações')).toBeOnTheScreen()
    expect(
      screen.getByLabelText(
        'Marcação às 17:03:10, Casa de máquinas, Fora do local · 1,7 km, com observações',
      ),
    ).toBeOnTheScreen()
  })

  it('opens the details of a punch with its observations and integrity code', async () => {
    await renderWithAuth(
      <HistoryScreen />,
      signedInRoutes({ 'GET /api/v1/punches/mine': () => json(punches) }),
    )

    await fireEvent.press(
      await screen.findByLabelText(
        'Marcação às 17:03:10, Casa de máquinas, Fora do local · 1,7 km, com observações',
      ),
    )

    expect(await screen.findByText('Marcação')).toBeOnTheScreen()
    expect(screen.getByText('a3f09c41e2b7…')).toBeOnTheScreen()
    expect(screen.getByText(/Registrada fora da área do local de trabalho\./)).toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('button', { name: 'Fechar' }))
    await waitFor(() => expect(screen.queryByText('a3f09c41e2b7…')).not.toBeOnTheScreen())
  })

  it('lists punches waiting to be sent and refused by the server', async () => {
    const queue = createPunchQueue()
    await queue.add(
      { ...queued, eventId: 'e1', capturedAt: '2026-12-17T11:40:00.000Z' },
      employee.id,
      '2026-12-17T08:40:00',
    )
    await queue.add(
      { ...queued, eventId: 'e2', capturedAt: '2026-12-16T20:10:00.000Z' },
      employee.id,
      '2026-12-16T17:10:00',
    )
    await queue.reject('e2', 'Este aparelho foi revogado.')
    await renderWithAuth(
      <HistoryScreen />,
      signedInRoutes({
        'GET /api/v1/punches/mine': () => json([]),
        'POST /api/v1/punches': () => {
          throw new TypeError('Network request failed')
        },
      }),
    )

    expect(await screen.findByText('Aguardando envio')).toBeOnTheScreen()
    expect(screen.getByText('Hoje · 08:40:00')).toBeOnTheScreen()
    expect(screen.getByText('Salva no aparelho · Capturada · precisão 14 m')).toBeOnTheScreen()
    expect(screen.getByText('Recusada: Este aparelho foi revogado.')).toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('button', { name: 'Descartar' }))
    await waitFor(() =>
      expect(screen.queryByText('Recusada: Este aparelho foi revogado.')).not.toBeOnTheScreen(),
    )
    expect(screen.getByText('Hoje · 08:40:00')).toBeOnTheScreen()
  })

  it('shows an empty state without punches', async () => {
    await renderWithAuth(
      <HistoryScreen />,
      signedInRoutes({ 'GET /api/v1/punches/mine': () => json([]) }),
    )

    expect(await screen.findByText('Nenhuma marcação')).toBeOnTheScreen()
  })

  it('offers a retry when the history cannot be loaded', async () => {
    let calls = 0
    await renderWithAuth(
      <HistoryScreen />,
      signedInRoutes({
        'GET /api/v1/punches/mine': () => {
          calls += 1
          return calls === 1 ? json({ status: 500 }, 500) : json(punches)
        },
      }),
    )

    expect(await screen.findByText('Não foi possível carregar suas marcações.')).toBeOnTheScreen()
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(await screen.findByText('Hoje')).toBeOnTheScreen()
  })
})
