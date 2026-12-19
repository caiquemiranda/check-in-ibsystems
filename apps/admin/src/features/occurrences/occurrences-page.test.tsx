import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bodyOf, json, renderSignedIn, supervisorUser } from '@/test/render'
import { OccurrencesPage } from './occurrences-page'

const routes = [{ path: '/ocorrencias', element: <OccurrencesPage /> }]

const mocked = {
  id: 'p7',
  nsr: 57,
  eventId: '0d6c3f9e-1111-4222-8333-444455556677',
  employeeId: 'f1',
  employeeName: 'Ana Ribeiro',
  employeeRegistration: '2003',
  deviceId: 'd1',
  punchedAt: '2026-12-17T10:58:32Z',
  localDateTime: '2026-12-17T07:58:32',
  timeZone: 'America/Bahia',
  capturedAt: '2026-12-17T10:58:30Z',
  receivedAt: '2026-12-17T10:58:32Z',
  latitude: -12.95,
  longitude: -38.44,
  accuracyMeters: 4,
  locationStatus: 'GRANTED',
  workLocationName: 'Casa de máquinas',
  clientName: 'Shopping Paralela',
  radiusMeters: 150,
  distanceMeters: 1730,
  insideGeofence: false,
  offline: false,
  signatureValid: true,
  flags: ['OUTSIDE_GEOFENCE', 'MOCK_LOCATION'],
  riskScore: 70,
  riskLevel: 'PRIORITY',
  previousHash: '0'.repeat(64),
  hash: 'a3f09c41e2b7d5c8'.repeat(4),
}

const previousReview = {
  id: 'r1',
  decision: 'LEGITIMATE',
  note: 'Funcionário estava em treinamento externo autorizado.',
  reviewerName: 'Carla Souza',
  reviewedAt: '2026-12-17T12:00:00Z',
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
}

function lastSearch(requests: Request[]) {
  return new URL(requests.filter((r) => r.url.includes('/api/v1/punches?')).at(-1)!.url)
    .searchParams
}

describe('OccurrencesPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 17, 9, 0, 0), toFake: ['Date'] })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('lists punches pending review from the last thirty days', async () => {
    const { requests } = renderSignedIn(routes, '/ocorrencias', {
      ...baseRoutes,
      'GET /api/v1/punches': () => json(page([mocked])),
    })

    expect(await screen.findByText('70 · Revisão prioritária')).toBeInTheDocument()
    expect(screen.getByText('GPS simulado')).toBeInTheDocument()
    expect(screen.getByText('Pendente')).toBeInTheDocument()

    const query = lastSearch(requests)
    expect(query.get('from')).toBe('2026-11-18')
    expect(query.get('to')).toBe('2026-12-17')
    expect(query.get('minRisk')).toBe('20')
    expect(query.get('review')).toBe('PENDING')
  })

  it('filters by score and review status', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/ocorrencias', {
      ...baseRoutes,
      'GET /api/v1/punches': () => json(page([])),
    })

    expect(
      await screen.findByText('Nenhuma ocorrência pendente de análise no período.'),
    ).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Pontuação'), '70')
    await user.selectOptions(screen.getByLabelText('Análise'), 'REVIEWED')

    await waitFor(() => {
      const query = lastSearch(requests)
      expect(query.get('minRisk')).toBe('70')
      expect(query.get('review')).toBe('REVIEWED')
    })
    expect(await screen.findByText('Nenhuma ocorrência no período.')).toBeInTheDocument()
  })

  it('records a review with a decision and a justification', async () => {
    const user = userEvent.setup()
    let reviewed = false
    const { requests } = renderSignedIn(
      routes,
      '/ocorrencias',
      {
        ...baseRoutes,
        'GET /api/v1/punches': () => json(page(reviewed ? [] : [mocked])),
        'GET /api/v1/punches/p7/reviews': () => json([]),
        'POST /api/v1/punches/p7/reviews': () => {
          reviewed = true
          return json({ ...previousReview, decision: 'IRREGULAR' }, 201)
        },
      },
      supervisorUser,
    )

    await user.click(await screen.findByRole('button', { name: 'Analisar marcação NSR 57' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Análise da marcação NSR 57')).toBeInTheDocument()
    expect(await within(dialog).findByText('Nenhuma análise registrada.')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Registrar análise' }))
    expect(await within(dialog).findByText('Escolha uma decisão.')).toBeInTheDocument()
    expect(
      within(dialog).getByText('Descreva a análise em pelo menos 10 caracteres.'),
    ).toBeInTheDocument()

    await user.click(within(dialog).getByRole('radio', { name: /Irregular/ }))
    await user.type(
      within(dialog).getByLabelText('Justificativa'),
      'Localização simulada confirmada pelo aparelho.',
    )
    await user.click(within(dialog).getByRole('button', { name: 'Registrar análise' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const post = requests.find((r) => r.method === 'POST' && r.url.endsWith('/reviews'))!
    expect(await bodyOf(post)).toEqual({
      decision: 'IRREGULAR',
      note: 'Localização simulada confirmada pelo aparelho.',
    })
    expect(
      await screen.findByText('Nenhuma ocorrência pendente de análise no período.'),
    ).toBeInTheDocument()
  })

  it('shows the review history and the server refusal', async () => {
    const user = userEvent.setup()
    renderSignedIn(routes, '/ocorrencias', {
      ...baseRoutes,
      'GET /api/v1/punches': () => json(page([{ ...mocked, review: previousReview }])),
      'GET /api/v1/punches/p7/reviews': () => json([previousReview]),
      'POST /api/v1/punches/p7/reviews': () =>
        json({ status: 403, code: 'forbidden', detail: 'Acesso negado.' }, 403),
    })

    expect(await screen.findByText('Legítima')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Analisar marcação NSR 57' }))
    const dialog = await screen.findByRole('dialog')

    expect(
      await within(dialog).findByText('Funcionário estava em treinamento externo autorizado.'),
    ).toBeInTheDocument()
    expect(within(dialog).getByText('Nova análise')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('radio', { name: /Legítima/ }))
    await user.type(within(dialog).getByLabelText('Justificativa'), 'Confirmado novamente.')
    await user.click(within(dialog).getByRole('button', { name: 'Registrar análise' }))

    expect(await screen.findByText('Acesso negado.')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
