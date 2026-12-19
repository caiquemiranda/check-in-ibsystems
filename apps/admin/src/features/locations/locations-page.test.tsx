import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { bodyOf, json, renderSignedIn, supervisorUser } from '@/test/render'
import { LocationsPage } from './locations-page'

const routes = [{ path: '/locais', element: <LocationsPage /> }]

const client = { id: 'k1', name: 'Shopping Paralela', cnpj: '11222333000181', status: 'ACTIVE' }

const location = {
  id: 'w1',
  clientId: 'k1',
  name: 'Casa de máquinas',
  addressLine: 'Av. Luís Viana, 8544',
  city: 'Salvador',
  state: 'BA',
  latitude: -12.937,
  longitude: -38.4318,
  radiusMeters: 150,
  validFrom: '2026-01-05',
  status: 'ACTIVE',
}

const assignment = {
  id: 'a1',
  employeeId: 'f1',
  employeeName: 'Carlos Souza',
  employeeRegistration: '1001',
  workLocationId: 'w1',
  workLocationName: 'Casa de máquinas',
  clientName: 'Shopping Paralela',
  validFrom: '2026-01-05',
  active: true,
}

const employees = {
  content: [
    { id: 'f1', fullName: 'Carlos Souza', registration: '1001', status: 'ACTIVE' },
    { id: 'f2', fullName: 'Ana Ribeiro', registration: '2003', status: 'ACTIVE' },
  ],
  page: 0,
  size: 100,
  totalElements: 2,
  totalPages: 1,
}

const baseRoutes = {
  'GET /api/v1/clients': () => json([client]),
  'GET /api/v1/work-locations': () => json([location]),
}

describe('LocationsPage', () => {
  it('lists clients and work locations with coordinates, radius and period', async () => {
    renderSignedIn(routes, '/locais', baseRoutes)

    expect(await screen.findByText('11.222.333/0001-81')).toBeInTheDocument()
    expect(await screen.findByText('Casa de máquinas')).toBeInTheDocument()
    expect(screen.getAllByRole('cell', { name: 'Shopping Paralela' })).toHaveLength(2)
    expect(screen.getByText('150 m')).toBeInTheDocument()
    expect(screen.getByText('05/01/2026 – sem término')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /-12.937000, -38.431800/ })).toHaveAttribute(
      'href',
      expect.stringContaining('mlat=-12.937&mlon=-38.4318'),
    )
  })

  it('creates a work location from pasted coordinates', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/locais', {
      ...baseRoutes,
      'POST /api/v1/work-locations': () => json({ ...location, id: 'w2' }, 201),
    })

    await user.click(await screen.findByRole('button', { name: 'Novo local' }))
    const dialog = await screen.findByRole('dialog')
    await user.selectOptions(within(dialog).getByLabelText('Cliente'), 'k1')
    await user.type(within(dialog).getByLabelText('Nome do local'), 'Subestação')
    await user.type(within(dialog).getByLabelText('Endereço'), 'Av. Luís Viana, 8544')
    await user.type(within(dialog).getByLabelText('Cidade'), 'Salvador')
    await user.selectOptions(within(dialog).getByLabelText('UF'), 'BA')
    await user.click(within(dialog).getByLabelText('Latitude'))
    await user.paste('-12.9370, -38.4318')
    expect(within(dialog).getByLabelText('Longitude')).toHaveValue('-38.4318')
    await user.clear(within(dialog).getByLabelText('Raio da cerca (metros)'))
    await user.type(within(dialog).getByLabelText('Raio da cerca (metros)'), '200')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const post = requests.find((request) => request.method === 'POST')!
    expect(await bodyOf(post)).toMatchObject({
      clientId: 'k1',
      name: 'Subestação',
      state: 'BA',
      latitude: -12.937,
      longitude: -38.4318,
      radiusMeters: 200,
    })
  })

  it('rejects a radius outside the accepted range', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/locais', baseRoutes)

    await user.click(await screen.findByRole('button', { name: 'Editar Casa de máquinas' }))
    const dialog = await screen.findByRole('dialog')
    await user.clear(within(dialog).getByLabelText('Raio da cerca (metros)'))
    await user.type(within(dialog).getByLabelText('Raio da cerca (metros)'), '6000')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))

    expect(
      await within(dialog).findByText('O raio deve ficar entre 10 e 5.000 metros.'),
    ).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Cliente')).toBeDisabled()
    expect(requests.some((request) => request.method === 'PUT')).toBe(false)
  })

  it('shows assignments and reports an overlapping one on the employee field', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/locais', {
      ...baseRoutes,
      'GET /api/v1/assignments': () => json([assignment]),
      'GET /api/v1/employees': () => json(employees),
      'POST /api/v1/assignments': () =>
        json(
          {
            status: 409,
            code: 'overlapping_assignment',
            detail: 'O funcionário já está vinculado a este local no período informado.',
          },
          409,
        ),
    })

    await user.click(await screen.findByRole('button', { name: 'Vínculos de Casa de máquinas' }))
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('Carlos Souza')).toBeInTheDocument()
    expect(within(dialog).getByText('Vigente')).toBeInTheDocument()

    await within(dialog).findByRole('option', { name: 'Carlos Souza · 1001' })
    await user.selectOptions(within(dialog).getByLabelText('Funcionário'), 'f1')
    await user.click(within(dialog).getByRole('button', { name: 'Vincular' }))

    expect(
      await within(dialog).findByText(
        'O funcionário já está vinculado a este local no período informado.',
      ),
    ).toBeInTheDocument()
    const post = requests.find((request) => request.method === 'POST')!
    expect(await bodyOf(post)).toMatchObject({ employeeId: 'f1', workLocationId: 'w1' })
    expect(
      new URL(
        requests.find((request) => request.url.includes('assignments'))!.url,
      ).searchParams.get('workLocationId'),
    ).toBe('w1')
  })

  it('tests a coordinate against the geofence', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/locais', {
      ...baseRoutes,
      'GET /api/v1/work-locations/w1/geofence': () =>
        json({ workLocationId: 'w1', distanceMeters: 1830.4, radiusMeters: 150, inside: false }),
    })

    await user.click(
      await screen.findByRole('button', { name: 'Testar cerca de Casa de máquinas' }),
    )
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Latitude'), '-12,9500')
    await user.type(within(dialog).getByLabelText('Longitude'), '-38,4400')
    await user.click(within(dialog).getByRole('button', { name: 'Verificar' }))

    expect(await within(dialog).findByRole('status')).toHaveTextContent(
      'Fora da cerca: 1,8 km do centro, para um raio de 150 m.',
    )
    const query = new URL(requests.at(-1)!.url).searchParams
    expect(query.get('latitude')).toBe('-12.95')
    expect(query.get('longitude')).toBe('-38.44')
  })

  it('lets supervisors consult without editing', async () => {
    const user = userEvent.setup()
    renderSignedIn(
      routes,
      '/locais',
      { ...baseRoutes, 'GET /api/v1/assignments': () => json([assignment]) },
      supervisorUser,
    )

    expect(await screen.findByText('Casa de máquinas')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Novo cliente' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Novo local' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Editar Casa de máquinas' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Vínculos de Casa de máquinas' }))
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('Carlos Souza')).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Vincular' })).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: /Encerrar/ })).not.toBeInTheDocument()
  })
})
