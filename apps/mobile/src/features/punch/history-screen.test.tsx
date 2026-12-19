import { fireEvent, screen, waitFor } from '@testing-library/react-native'
import HistoryScreen from '@/app/(app)/history'
import { json, renderWithAuth, signedInRoutes } from '@/test/render'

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
