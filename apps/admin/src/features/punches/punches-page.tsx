import { ChevronLeftIcon, ChevronRightIcon, EyeIcon } from 'lucide-react'
import { useState } from 'react'
import { FormField } from '@/components/form-field'
import { PageHeader } from '@/components/page-header'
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
import { useActiveEmployees } from '@/features/employees/queries'
import { useWorkLocations } from '@/features/locations/queries'
import { formatLocalDateTime, shiftIsoDate, todayIso } from '@/lib/format'
import { PunchDetailsDialog } from './punch-details-dialog'
import { PunchFlagBadges } from './punch-flag-badges'
import { PunchLocation } from './punch-location'
import { RiskBadge } from './risk'
import { PAGE_SIZE, type Punch, type PunchFilters, usePunches } from './queries'

const MAX_DAYS = 93

function initialFilters(): PunchFilters {
  const today = todayIso()
  return {
    from: shiftIsoDate(today, -6),
    to: today,
    employeeId: '',
    workLocationId: '',
    flaggedOnly: false,
    page: 0,
  }
}

function periodError(from: string, to: string): string | undefined {
  if (!from || !to) return 'Informe o período.'
  if (from > to) return 'A data inicial deve ser anterior à final.'
  if (shiftIsoDate(from, MAX_DAYS - 1) < to) return `O período máximo é de ${MAX_DAYS} dias.`
  return undefined
}

export function PunchesPage() {
  const [filters, setFilters] = useState(initialFilters)
  const [selected, setSelected] = useState<Punch | null>(null)
  const employees = useActiveEmployees()
  const workLocations = useWorkLocations('')
  const invalidPeriod = periodError(filters.from, filters.to)
  const punches = usePunches(filters, !invalidPeriod)

  function update(changes: Partial<PunchFilters>) {
    setFilters((current) => ({ ...current, ...changes, page: changes.page ?? 0 }))
  }

  const data = punches.data
  const total = data?.totalElements ?? 0
  const first = total === 0 ? 0 : filters.page * PAGE_SIZE + 1
  const last = Math.min(total, (filters.page + 1) * PAGE_SIZE)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marcações"
        description="Registros de ponto recebidos dos aplicativos, imutáveis e com NSR sequencial."
      />

      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[9.5rem_9.5rem_1fr_1fr_auto] xl:items-end">
            <FormField id="punches-from" label="De">
              <Input
                id="punches-from"
                type="date"
                value={filters.from}
                max={filters.to}
                onChange={(event) => update({ from: event.target.value })}
              />
            </FormField>
            <FormField id="punches-to" label="Até">
              <Input
                id="punches-to"
                type="date"
                value={filters.to}
                min={filters.from}
                onChange={(event) => update({ to: event.target.value })}
              />
            </FormField>
            <FormField id="punches-employee" label="Funcionário">
              <NativeSelect
                id="punches-employee"
                containerClassName="w-full"
                value={filters.employeeId}
                onChange={(event) => update({ employeeId: event.target.value })}
              >
                <option value="">Todos os funcionários</option>
                {employees.data?.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.fullName} · {employee.registration}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="punches-location" label="Local de trabalho">
              <NativeSelect
                id="punches-location"
                containerClassName="w-full"
                value={filters.workLocationId}
                onChange={(event) => update({ workLocationId: event.target.value })}
              >
                <option value="">Todos os locais</option>
                {workLocations.data?.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <label className="flex h-9 items-center gap-2 text-sm whitespace-nowrap">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={filters.flaggedOnly}
                onChange={(event) => update({ flaggedOnly: event.target.checked })}
              />
              Somente com alertas
            </label>
          </div>

          {invalidPeriod && (
            <p role="alert" className="text-sm text-destructive">
              {invalidPeriod}
            </p>
          )}

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data e hora</TableHead>
                <TableHead className="text-right">NSR</TableHead>
                <TableHead>Funcionário</TableHead>
                <TableHead>Local</TableHead>
                <TableHead>Localização</TableHead>
                <TableHead>Alertas</TableHead>
                <TableHead>Risco</TableHead>
                <TableHead className="w-12" aria-label="Ações" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableState
                columns={8}
                isLoading={!invalidPeriod && punches.isLoading}
                isError={punches.isError}
                isEmpty={data?.content?.length === 0}
                emptyMessage={
                  filters.flaggedOnly
                    ? 'Nenhuma marcação com alertas no período.'
                    : 'Nenhuma marcação no período.'
                }
              />
              {!invalidPeriod &&
                data?.content?.map((punch) => (
                  <TableRow key={punch.id}>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {formatLocalDateTime(punch.localDateTime)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{punch.nsr}</TableCell>
                    <TableCell>
                      <div className="font-medium">{punch.employeeName}</div>
                      <div className="text-xs text-muted-foreground">
                        Matrícula {punch.employeeRegistration}
                      </div>
                    </TableCell>
                    <TableCell>
                      {punch.workLocationName ?? (
                        <span className="text-muted-foreground">Sem vínculo</span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <PunchLocation punch={punch} />
                    </TableCell>
                    <TableCell>
                      <PunchFlagBadges punch={punch} />
                    </TableCell>
                    <TableCell>
                      <RiskBadge punch={punch} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Ver marcação NSR ${punch.nsr}`}
                        onClick={() => setSelected(punch)}
                      >
                        <EyeIcon />
                      </Button>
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
                disabled={filters.page === 0}
                onClick={() => update({ page: filters.page - 1 })}
              >
                <ChevronLeftIcon />
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={filters.page + 1 >= (data?.totalPages ?? 0)}
                onClick={() => update({ page: filters.page + 1 })}
              >
                Próxima
                <ChevronRightIcon />
              </Button>
            </div>
          </nav>
        </CardContent>
      </Card>

      <PunchDetailsDialog punch={selected} onOpenChange={() => setSelected(null)} />
    </div>
  )
}
