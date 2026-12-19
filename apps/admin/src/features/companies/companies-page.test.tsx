import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { bodyOf, json, renderSignedIn, supervisorUser } from '@/test/render'
import { CompaniesPage } from './companies-page'

const routes = [{ path: '/empresas', element: <CompaniesPage /> }]

const company = {
  id: 'c1',
  legalName: 'IBSystems Tecnologia Ltda',
  tradeName: 'IBSystems',
  cnpj: '11222333000181',
  status: 'ACTIVE',
}

const establishment = {
  id: 'e1',
  companyId: 'c1',
  name: 'Matriz Salvador',
  addressLine: 'Av. Tancredo Neves, 1000',
  city: 'Salvador',
  state: 'BA',
  postalCode: '41820021',
  timeZone: 'America/Bahia',
  status: 'ACTIVE',
}

describe('CompaniesPage', () => {
  it('lists companies and establishments with formatted documents', async () => {
    renderSignedIn(routes, '/empresas', {
      'GET /api/v1/companies': () => json([company]),
      'GET /api/v1/establishments': () => json([establishment]),
    })

    expect(await screen.findByText('IBSystems Tecnologia Ltda')).toBeInTheDocument()
    expect(screen.getByText('11.222.333/0001-81')).toBeInTheDocument()
    expect(await screen.findByText('Matriz Salvador')).toBeInTheDocument()
    expect(screen.getByText('Salvador/BA')).toBeInTheDocument()
    expect(screen.getByText('Bahia')).toBeInTheDocument()
  })

  it('creates a company and reports a duplicate cnpj on the field', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/empresas', {
      'GET /api/v1/companies': () => json([]),
      'GET /api/v1/establishments': () => json([]),
      'POST /api/v1/companies': () =>
        json(
          { status: 409, code: 'duplicate_cnpj', detail: 'Já existe uma empresa com este CNPJ.' },
          409,
        ),
    })

    await user.click(await screen.findByRole('button', { name: 'Nova empresa' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Razão social'), 'IBSystems Tecnologia Ltda')
    await user.type(within(dialog).getByLabelText('CNPJ'), '11.222.333/0001-81')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))

    expect(
      await within(dialog).findByText('Já existe uma empresa com este CNPJ.'),
    ).toBeInTheDocument()
    const post = requests.find((request) => request.method === 'POST')!
    expect(await bodyOf(post)).toMatchObject({
      legalName: 'IBSystems Tecnologia Ltda',
      cnpj: '11.222.333/0001-81',
    })
  })

  it('validates required establishment fields before sending', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/empresas', {
      'GET /api/v1/companies': () => json([company]),
      'GET /api/v1/establishments': () => json([]),
    })

    await user.click(await screen.findByRole('button', { name: 'Novo estabelecimento' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))

    expect(await within(dialog).findByText('Informe o nome.')).toBeInTheDocument()
    expect(within(dialog).getByText('Selecione a UF.')).toBeInTheDocument()
    await waitFor(() => expect(requests.some((request) => request.method === 'POST')).toBe(false))
  })

  it('hides editing actions from supervisors', async () => {
    renderSignedIn(
      routes,
      '/empresas',
      {
        'GET /api/v1/companies': () => json([company]),
        'GET /api/v1/establishments': () => json([establishment]),
      },
      supervisorUser,
    )

    expect(await screen.findByText('IBSystems Tecnologia Ltda')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Nova empresa' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument()
  })
})
