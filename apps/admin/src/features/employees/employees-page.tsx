import {
  ChevronLeftIcon,
  ChevronRightIcon,
  KeyRoundIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SmartphoneIcon,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { TableState } from '@/components/table-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { isAdmin, useAuth } from '@/features/auth/auth-context'
import { useEstablishments } from '@/features/companies/queries'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { formatCpf } from '@/lib/format'
import { DevicesDialog } from './devices-dialog'
import { EmployeeDialog } from './employee-dialog'
import { type Employee, type EmployeeFilters, PAGE_SIZE, useEmployees } from './queries'
import { ResetPasswordDialog } from './reset-password-dialog'

export function EmployeesPage() {
  const { user } = useAuth()
  const canEdit = isAdmin(user)
  const establishments = useEstablishments()
  const [search, setSearch] = useState('')
  const [establishmentId, setEstablishmentId] = useState('')
  const [status, setStatus] = useState<EmployeeFilters['status']>('ACTIVE')
  const [page, setPage] = useState(0)
  const debouncedSearch = useDebouncedValue(search.trim())
  const employees = useEmployees({ search: debouncedSearch, establishmentId, status, page })
  const [editing, setEditing] = useState<{ open: boolean; employee: Employee | null }>({
    open: false,
    employee: null,
  })
  const [resetting, setResetting] = useState<Employee | null>(null)
  const [devicesOf, setDevicesOf] = useState<Employee | null>(null)

  const establishmentNames = useMemo(
    () => new Map((establishments.data ?? []).map((item) => [item.id, item.name])),
    [establishments.data],
  )

  const data = employees.data
  const total = data?.totalElements ?? 0
  const first = total === 0 ? 0 : page * PAGE_SIZE + 1
  const last = Math.min(total, (page + 1) * PAGE_SIZE)
  const columns = 7

  return (
    <div className="space-y-6">
      <PageHeader
        title="Funcionários"
        description="Cadastro funcional e acesso ao aplicativo de registro de ponto."
        actions={
          canEdit && (
            <Button
              disabled={!establishments.data?.some((item) => item.status === 'ACTIVE')}
              onClick={() => setEditing({ open: true, employee: null })}
            >
              <PlusIcon />
              Novo funcionário
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-[1fr_14rem_10rem]">
            <div className="relative">
              <SearchIcon
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                type="search"
                aria-label="Pesquisar por nome, CPF ou matrícula"
                placeholder="Pesquisar por nome, CPF ou matrícula"
                className="pl-8"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(0)
                }}
              />
            </div>
            <NativeSelect
              aria-label="Estabelecimento"
              value={establishmentId}
              onChange={(event) => {
                setEstablishmentId(event.target.value)
                setPage(0)
              }}
            >
              <option value="">Todos os estabelecimentos</option>
              {establishments.data?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="Situação"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as EmployeeFilters['status'])
                setPage(0)
              }}
            >
              <option value="ACTIVE">Ativos</option>
              <option value="INACTIVE">Inativos</option>
              <option value="">Todos</option>
            </NativeSelect>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Matrícula</TableHead>
                <TableHead>CPF</TableHead>
                <TableHead>Cargo</TableHead>
                <TableHead>Estabelecimento</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className={canEdit ? 'w-32' : 'w-12'} aria-label="Ações" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableState
                columns={columns}
                isLoading={employees.isLoading}
                isError={employees.isError}
                isEmpty={data?.content?.length === 0}
                emptyMessage={
                  debouncedSearch
                    ? 'Nenhum funcionário encontrado para a pesquisa.'
                    : 'Nenhum funcionário cadastrado.'
                }
              />
              {data?.content?.map((employee) => (
                <TableRow key={employee.id}>
                  <TableCell className="font-medium">{employee.fullName}</TableCell>
                  <TableCell className="tabular-nums">{employee.registration}</TableCell>
                  <TableCell className="tabular-nums">{formatCpf(employee.cpf)}</TableCell>
                  <TableCell>{employee.jobTitle}</TableCell>
                  <TableCell>
                    {establishmentNames.get(employee.establishmentId ?? '') ?? '—'}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={employee.status} />
                  </TableCell>
                  <TableCell className="space-x-1 text-right whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Aparelhos de ${employee.fullName}`}
                      onClick={() => setDevicesOf(employee)}
                    >
                      <SmartphoneIcon />
                    </Button>
                    {canEdit && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Editar ${employee.fullName}`}
                          onClick={() => setEditing({ open: true, employee })}
                        >
                          <PencilIcon />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Redefinir senha de ${employee.fullName}`}
                          onClick={() => setResetting(employee)}
                        >
                          <KeyRoundIcon />
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <nav
            aria-label="Paginação"
            className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground"
          >
            <p aria-live="polite">
              {total > 0 ? `Mostrando ${first}–${last} de ${total}` : 'Nenhum resultado'}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((current) => current - 1)}
              >
                <ChevronLeftIcon />
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page + 1 >= (data?.totalPages ?? 0)}
                onClick={() => setPage((current) => current + 1)}
              >
                Próxima
                <ChevronRightIcon />
              </Button>
            </div>
          </nav>
        </CardContent>
      </Card>

      <EmployeeDialog
        open={editing.open}
        employee={editing.employee}
        establishments={establishments.data ?? []}
        onOpenChange={(open) => setEditing((current) => ({ ...current, open }))}
      />
      <ResetPasswordDialog employee={resetting} onOpenChange={() => setResetting(null)} />
      <DevicesDialog
        employee={devicesOf}
        canManage={canEdit}
        onOpenChange={() => setDevicesOf(null)}
      />
    </div>
  )
}
