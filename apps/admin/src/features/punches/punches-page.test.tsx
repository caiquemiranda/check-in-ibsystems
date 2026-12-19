import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { json, renderSignedIn } from '@/test/render'
import { PunchesPage } from './punches-page'

const routes = [{ path: '/marcacoes', element: <PunchesPage /> }]

const inside = {
  id: 'p1',
  nsr: 41,
  eventId: '0d6c3f9e-1111-4222-8333-444455556666',
  employeeId: 'f1',
  employeeName: 'Ana Ribeiro',
  employeeRegistration: '2003',
  deviceId: 'd1',
  punchedAt: '2026-12-17T10:58:32Z',
  localDateTime: '2026-12-17T07:58:32',
  timeZone: 'America/Bahia',
  capturedAt: '2026-12-17T10:58:30Z',
  receivedAt: '2026-12-17T10:58:32Z',
  latitude: -12.9378,
  longitude: -38.4321,
  accuracyMeters: 14,
  locationStatus: 'GRANTED',
  workLocationName: 'Casa de máquinas',
  clientName: 'Shopping Paralela',
  radiusMeters: 150,
  distanceMeters: 54.9,
  insideGeofence: true,
  flags: [],
  riskScore: 0,
  riskLevel: 'NORMAL',
  offline: false,
  trustedTime: '2026-12-17T10:58:31Z',
  signatureValid: true,
  previousHash: '0'.repeat(64),
  hash: 'a3f09c41e2b7d5c8'.repeat(4),
}

const outside = {
  ...inside,
  id: 'p2',
  nsr: 42,
  localDateTime: '2026-12-17T12:03:10',
  latitude: -12.95,
  longitude: -38.44,
  distanceMeters: 1730,
  insideGeofence: false,
  flags: ['OUTSIDE_GEOFENCE', 'UNVERIFIED_DEVICE'],
  riskScore: 35,
  riskLevel: 'ATTENTION',
}

const withoutLocation = {
  ...inside,
  id: 'p3',
  nsr: 43,
  latitude: null,
  longitude: null,
  accuracyMeters: null,
  locationStatus: 'DENIED',
  distanceMeters: null,
  insideGeofence: null,
  flags: ['NO_LOCATION'],
}

const page = (content: unknown[]) => ({
  content,
  page: 0,
  size: 50,
  totalElements: content.length,
  totalPages: 1,
})

const baseRoutes = {
  'GET /api/v1/employees': () =>
    json({ content: [{ id: 'f1', fullName: 'Ana Ribeiro', registration: '2003' }] }),
  'GET /api/v1/work-locations': () => json([{ id: 'w1', name: 'Casa de máquinas' }]),
}

describe('PunchesPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 17, 9, 0, 0), toFake: ['Date'] })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('lists the punches of the last seven days with location and alerts', async () => {
    const { requests } = renderSignedIn(routes, '/marcacoes', {
      ...baseRoutes,
      'GET /api/v1/punches': () => json(page([outside, inside])),
    })

    expect(await screen.findByText('17/12/2026 07:58:32')).toBeInTheDocument()
    expect(screen.getByText('Dentro · 55 m')).toBeInTheDocument()
    expect(screen.getByText('Fora · 1,7 km')).toBeInTheDocument()
    expect(screen.getByText('Fora da cerca')).toBeInTheDocument()
    expect(screen.getByText('Aparelho não confirmado')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1–2 de 2')).toBeInTheDocument()
    expect(screen.getByText('35 · Atenção')).toBeInTheDocument()
    expect(screen.getByText('0 · Normal')).toBeInTheDocument()

    const search = requests.find((request) => request.url.includes('/api/v1/punches'))!
    const query = new URL(search.url).searchParams
    expect(query.get('from')).toBe('2026-12-11')
    expect(query.get('to')).toBe('2026-12-17')
    expect(query.has('flaggedOnly')).toBe(false)
  })

  it('filters punches with alerts and by employee', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/marcacoes', {
      ...baseRoutes,
      'GET /api/v1/punches': () => json(page([outside])),
    })

    await screen.findByText('Fora · 1,7 km')
    await user.click(screen.getByLabelText('Somente com alertas'))
    await user.selectOptions(screen.getByLabelText('Funcionário'), 'f1')

    await waitFor(() => {
      const last = new URL(requests.filter((r) => r.url.includes('/punches')).at(-1)!.url)
      expect(last.searchParams.get('flaggedOnly')).toBe('true')
      expect(last.searchParams.get('employeeId')).toBe('f1')
    })
  })

  it('rejects an inverted or too long period without searching', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/marcacoes', {
      ...baseRoutes,
      'GET /api/v1/punches': () => json(page([])),
    })

    await screen.findByText('Nenhuma marcação no período.')
    const before = requests.filter((r) => r.url.includes('/punches')).length

    const from = screen.getByLabelText('De')
    await user.clear(from)
    await user.type(from, '2026-12-20')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A data inicial deve ser anterior à final.',
    )

    await user.clear(from)
    await user.type(from, '2026-01-01')
    expect(await screen.findByRole('alert')).toHaveTextContent('O período máximo é de 93 dias.')
    expect(requests.filter((r) => r.url.includes('/punches'))).toHaveLength(before)
  })

  it('shows the full details of a punch', async () => {
    const user = userEvent.setup()
    renderSignedIn(routes, '/marcacoes', {
      ...baseRoutes,
      'GET /api/v1/punches': () => json(page([outside])),
    })

    await user.click(await screen.findByRole('button', { name: 'Ver marcação NSR 42' }))
    const dialog = await screen.findByRole('dialog')

    expect(within(dialog).getByText('Marcação NSR 42')).toBeInTheDocument()
    expect(
      within(dialog).getByText(/A posição informada estava fora do raio do local de trabalho\./),
    ).toBeInTheDocument()
    expect(within(dialog).getByText('17/12/2026, 07:58:30 (Brasília)')).toBeInTheDocument()
    expect(within(dialog).getAllByText('17/12/2026, 07:58:32 (Brasília)')).toHaveLength(2)
    expect(within(dialog).getByText('(raio 150 m)')).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: /-12.950000, -38.440000/ })).toHaveAttribute(
      'href',
      expect.stringContaining('mlat=-12.95&mlon=-38.44'),
    )
    expect(within(dialog).getByText(outside.hash)).toBeInTheDocument()
    expect(within(dialog).getByText('35 · Atenção')).toBeInTheDocument()
    expect(within(dialog).getByText('Pendente')).toBeInTheDocument()
    expect(within(dialog).getByText('Válida')).toBeInTheDocument()
    expect(within(dialog).getByText('Online')).toBeInTheDocument()
  })

  it('shows a punch without location as returned by the api', async () => {
    const user = userEvent.setup()
    renderSignedIn(routes, '/marcacoes', {
      ...baseRoutes,
      'GET /api/v1/punches': () => json(page([withoutLocation])),
    })

    const button = await screen.findByRole('button', { name: 'Ver marcação NSR 43' })
    expect(within(screen.getByRole('table')).getAllByText('Sem localização')).toHaveLength(2)
    await user.click(button)
    const dialog = await screen.findByRole('dialog')

    expect(within(dialog).getByText('— · Permissão negada')).toBeInTheDocument()
    expect(within(dialog).queryByRole('link')).not.toBeInTheDocument()
    expect(
      within(dialog).getByText(/A permissão foi negada ou o GPS não respondeu a tempo\./),
    ).toBeInTheDocument()
  })
})
