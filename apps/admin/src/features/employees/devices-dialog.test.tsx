import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { json, renderSignedIn, supervisorUser } from '@/test/render'
import { EmployeesPage } from './employees-page'

const routes = [{ path: '/funcionarios', element: <EmployeesPage /> }]

const carlos = {
  id: 'f1',
  fullName: 'Carlos Souza',
  cpf: '11144477735',
  registration: '1001',
  jobTitle: 'Técnico de campo',
  establishmentId: 'e1',
  status: 'ACTIVE',
}

const active = {
  id: 'd1',
  employeeId: 'f1',
  platform: 'ANDROID',
  model: 'Moto G84',
  appVersion: '0.1.0',
  status: 'ACTIVE',
  createdAt: '2026-12-10T12:00:00Z',
  lastSeenAt: '2026-12-17T10:58:00Z',
}

const pending = {
  ...active,
  id: 'd2',
  platform: 'IOS',
  model: 'iPhone 15',
  status: 'PENDING',
  createdAt: '2026-12-17T11:00:00Z',
}

function employeeRoutes(devices: () => unknown[], extra = {}) {
  return {
    'GET /api/v1/establishments': () => json([]),
    'GET /api/v1/employees': () =>
      json({ content: [carlos], page: 0, size: 20, totalElements: 1, totalPages: 1 }),
    'GET /api/v1/devices': () => json(devices()),
    ...extra,
  }
}

describe('DevicesDialog', () => {
  it('confirms a pending device after an explicit confirmation', async () => {
    const user = userEvent.setup()
    let devices = [pending, active]
    const { requests } = renderSignedIn(
      routes,
      '/funcionarios',
      employeeRoutes(() => devices, {
        'POST /api/v1/devices/d2/approve': () => {
          devices = [
            { ...pending, status: 'ACTIVE' },
            { ...active, status: 'REVOKED' },
          ]
          return json(devices[0])
        },
      }),
    )

    await user.click(await screen.findByRole('button', { name: 'Aparelhos de Carlos Souza' }))
    const dialog = await screen.findByRole('dialog')
    await within(dialog).findByText('iPhone 15 · iOS')
    const items = within(dialog).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Moto G84 · Android')
    expect(items[0]).toHaveTextContent('Confirmado')
    expect(items[1]).toHaveTextContent('Aguardando confirmação')

    await user.click(within(dialog).getByRole('button', { name: 'Confirmar aparelho' }))
    const confirmation = within(dialog).getByRole('alertdialog', { name: 'Confirmar ação' })
    expect(confirmation).toHaveTextContent('O aparelho confirmado atual, se houver, será revogado.')
    expect(requests.some((request) => request.method === 'POST')).toBe(false)

    await user.click(within(confirmation).getByRole('button', { name: 'Confirmar' }))

    await waitFor(() => expect(within(dialog).getByText('1 aparelho revogado')).toBeInTheDocument())
    expect(within(dialog).queryByText('Aguardando confirmação')).not.toBeInTheDocument()
    const updated = within(dialog).getAllByRole('listitem')
    expect(updated[0]).toHaveTextContent('iPhone 15')
    expect(updated[0]).toHaveTextContent('Confirmado')
  })

  it('revokes a device and allows cancelling the action', async () => {
    const user = userEvent.setup()
    let devices = [active]
    const { requests } = renderSignedIn(
      routes,
      '/funcionarios',
      employeeRoutes(() => devices, {
        'POST /api/v1/devices/d1/revoke': () => {
          devices = [{ ...active, status: 'REVOKED' }]
          return json(devices[0])
        },
      }),
    )

    await user.click(await screen.findByRole('button', { name: 'Aparelhos de Carlos Souza' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(await within(dialog).findByRole('button', { name: 'Revogar' }))
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(within(dialog).queryByRole('alertdialog')).not.toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Revogar' }))
    await user.click(within(dialog).getByRole('button', { name: 'Revogar aparelho' }))

    expect(await within(dialog).findByText('Revogado')).toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Revogar' })).not.toBeInTheDocument()
    expect(requests.filter((request) => request.method === 'POST')).toHaveLength(1)
  })

  it('lets supervisors see devices without managing them', async () => {
    const user = userEvent.setup()
    renderSignedIn(
      routes,
      '/funcionarios',
      employeeRoutes(() => [pending]),
      supervisorUser,
    )

    await user.click(await screen.findByRole('button', { name: 'Aparelhos de Carlos Souza' }))
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('iPhone 15 · iOS')).toBeInTheDocument()
    expect(
      within(dialog).queryByRole('button', { name: 'Confirmar aparelho' }),
    ).not.toBeInTheDocument()
    expect(within(dialog).queryByRole('button', { name: 'Revogar' })).not.toBeInTheDocument()
  })

  it('explains when the employee has no device yet', async () => {
    const user = userEvent.setup()
    renderSignedIn(
      routes,
      '/funcionarios',
      employeeRoutes(() => []),
    )

    await user.click(await screen.findByRole('button', { name: 'Aparelhos de Carlos Souza' }))
    expect(
      await screen.findByText(/O vínculo é criado no primeiro acesso pelo aplicativo\./),
    ).toBeInTheDocument()
  })
})
