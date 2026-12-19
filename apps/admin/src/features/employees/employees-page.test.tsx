import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { bodyOf, json, renderSignedIn } from '@/test/render'
import { EmployeesPage } from './employees-page'

const routes = [{ path: '/funcionarios', element: <EmployeesPage /> }]

const establishment = {
  id: 'e1',
  companyId: 'c1',
  name: 'Matriz Salvador',
  addressLine: 'Av. Tancredo Neves, 1632',
  city: 'Salvador',
  state: 'BA',
  timeZone: 'America/Bahia',
  status: 'ACTIVE',
}

const carlos = {
  id: 'f1',
  fullName: 'Carlos Souza',
  cpf: '11144477735',
  registration: '1001',
  jobTitle: 'Técnico de campo',
  admissionDate: '2026-03-02',
  establishmentId: 'e1',
  status: 'ACTIVE',
}

function page(content: unknown[], totalElements = content.length, number = 0) {
  return {
    content,
    page: number,
    size: 20,
    totalElements,
    totalPages: Math.ceil(totalElements / 20),
  }
}

function searchParams(requests: Request[]) {
  return requests
    .filter((request) => new URL(request.url).pathname === '/api/v1/employees')
    .map((request) => new URL(request.url).searchParams)
}

describe('EmployeesPage', () => {
  it('lists employees with formatted data and paginates', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/funcionarios', {
      'GET /api/v1/establishments': () => json([establishment]),
      'GET /api/v1/employees': (request) =>
        json(page([carlos], 45, Number(new URL(request.url).searchParams.get('page') ?? 0))),
    })

    expect(await screen.findByText('Carlos Souza')).toBeInTheDocument()
    expect(screen.getByText('111.444.777-35')).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Matriz Salvador' })).toBeInTheDocument()
    expect(screen.getByText('Mostrando 1–20 de 45')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Próxima/ }))

    expect(await screen.findByText('Mostrando 21–40 de 45')).toBeInTheDocument()
    expect(searchParams(requests).at(-1)?.get('page')).toBe('1')
    expect(searchParams(requests).at(-1)?.get('status')).toBe('ACTIVE')
  })

  it('searches by name after the user stops typing', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/funcionarios', {
      'GET /api/v1/establishments': () => json([establishment]),
      'GET /api/v1/employees': () => json(page([])),
    })

    await user.type(
      await screen.findByRole('searchbox', { name: 'Pesquisar por nome, CPF ou matrícula' }),
      'carlos',
    )

    await waitFor(() => expect(searchParams(requests).at(-1)?.get('search')).toBe('carlos'))
    expect(searchParams(requests).filter((params) => params.has('search'))).toHaveLength(1)
    expect(
      await screen.findByText('Nenhum funcionário encontrado para a pesquisa.'),
    ).toBeInTheDocument()
  })

  it('creates an employee and shows the password policy violation on the field', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/funcionarios', {
      'GET /api/v1/establishments': () => json([establishment]),
      'GET /api/v1/employees': () => json(page([])),
      'POST /api/v1/employees': () =>
        json(
          {
            status: 422,
            code: 'weak_password',
            detail: 'A senha não atende à política de segurança.',
            violations: ['A senha deve conter ao menos um número.'],
          },
          422,
        ),
    })

    await user.click(await screen.findByRole('button', { name: 'Novo funcionário' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Nome completo'), 'Carlos Souza')
    await user.type(within(dialog).getByLabelText('CPF'), '111.444.777-35')
    await user.type(within(dialog).getByLabelText('Matrícula'), '1001')
    await user.type(within(dialog).getByLabelText('Data de admissão'), '2026-03-02')
    await user.type(within(dialog).getByLabelText('Cargo'), 'Técnico de campo')
    await user.selectOptions(within(dialog).getByLabelText('Estabelecimento'), 'e1')
    await user.type(within(dialog).getByLabelText('Senha inicial'), 'senhasemnumero')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))

    expect(
      await within(dialog).findByText('A senha deve conter ao menos um número.'),
    ).toBeInTheDocument()
    const post = requests.find((request) => request.method === 'POST')!
    expect(await bodyOf(post)).toMatchObject({
      fullName: 'Carlos Souza',
      cpf: '111.444.777-35',
      registration: '1001',
      establishmentId: 'e1',
      initialPassword: 'senhasemnumero',
    })
  })

  it('requires matching passwords when resetting', async () => {
    const user = userEvent.setup()
    const { requests } = renderSignedIn(routes, '/funcionarios', {
      'GET /api/v1/establishments': () => json([establishment]),
      'GET /api/v1/employees': () => json(page([carlos])),
    })

    await user.click(await screen.findByRole('button', { name: 'Redefinir senha de Carlos Souza' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Nova senha'), 'NovaSenha2027')
    await user.type(within(dialog).getByLabelText('Confirme a nova senha'), 'OutraSenha2027')
    await user.click(within(dialog).getByRole('button', { name: 'Redefinir senha' }))

    expect(await within(dialog).findByText('As senhas não conferem.')).toBeInTheDocument()
    expect(requests.some((request) => request.method === 'PUT')).toBe(false)
  })
})
