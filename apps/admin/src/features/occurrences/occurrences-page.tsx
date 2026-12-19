import { ChevronLeftIcon, ChevronRightIcon, ShieldCheckIcon } from 'lucide-react'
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
import { PunchFlagBadges } from '@/features/punches/punch-flag-badges'
import {
  PAGE_SIZE,
  type Punch,
  type PunchFilters,
  type ReviewStatus,
  usePunches,
} from '@/features/punches/queries'
import { ReviewDialog } from '@/features/punches/review-dialog'
import { ReviewBadge, RiskBadge } from '@/features/punches/risk'
import { REVIEWABLE_SCORE } from '@/features/punches/risk-labels'
import { formatLocalDateTime, shiftIsoDate, todayIso } from '@/lib/format'

const MAX_DAYS = 93

const levels = [
  { value: REVIEWABLE_SCORE, label: 'A partir de Atenção (20+)' },
  { value: 40, label: 'A partir de Revisão recomendada (40+)' },
  { value: 70, label: 'Somente Revisão prioritária (70+)' },
]

const statuses: { value: ReviewStatus; label: string }[] = [
  { value: 'PENDING', label: 'Pendentes' },
  { value: 'REVIEWED', label: 'Analisadas' },
  { value: 'ANY', label: 'Todas' },
]

function initialFilters(): PunchFilters {
  const today = todayIso()
  return {
    from: shiftIsoDate(today, -29),
    to: today,
    employeeId: '',
    workLocationId: '',
    flaggedOnly: false,
    minRisk: REVIEWABLE_SCORE,
    review: 'PENDING',
    page: 0,
  }
}

function periodError(from: string, to: string): string | undefined {
  if (!from || !to) return 'Informe o período.'
  if (from > to) return 'A data inicial deve ser anterior à final.'
  if (shiftIsoDate(from, MAX_DAYS - 1) < to) return `O período máximo é de ${MAX_DAYS} dias.`
  return undefined
}

export function OccurrencesPage() {
  const [filters, setFilters] = useState(initialFilters)
  const [selected, setSelected] = useState<Punch | null>(null)
  const employees = useActiveEmployees()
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
        title="Ocorrências"
        description="Marcações com pontuação de risco a partir de 20, para análise de administradores e supervisores. A análise não altera a marcação."
      />

      <Card>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[9.5rem_9.5rem_1fr_1fr_10rem] xl:items-end">
            <FormField id="occurrences-from" label="De">
              <Input
                id="occurrences-from"
                type="date"
                value={filters.from}
                max={filters.to}
                onChange={(event) => update({ from: event.target.value })}
              />
            </FormField>
            <FormField id="occurrences-to" label="Até">
              <Input
                id="occurrences-to"
                type="date"
                value={filters.to}
                min={filters.from}
                onChange={(event) => update({ to: event.target.value })}
              />
            </FormField>
            <FormField id="occurrences-employee" label="Funcionário">
              <NativeSelect
                id="occurrences-employee"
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
            <FormField id="occurrences-level" label="Pontuação">
              <NativeSelect
                id="occurrences-level"
                containerClassName="w-full"
                value={String(filters.minRisk)}
                onChange={(event) => update({ minRisk: Number(event.target.value) })}
              >
                {levels.map((level) => (
                  <option key={level.value} value={level.value}>
                    {level.label}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="occurrences-status" label="Análise">
              <NativeSelect
                id="occurrences-status"
                containerClassName="w-full"
                value={filters.review}
                onChange={(event) => update({ review: event.target.value as ReviewStatus })}
              >
                {statuses.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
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
                <TableHead>Funcionário</TableHead>
                <TableHead>Local</TableHead>
                <TableHead>Ocorrências</TableHead>
                <TableHead>Risco</TableHead>
                <TableHead>Análise</TableHead>
                <TableHead className="w-28" aria-label="Ações" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableState
                columns={7}
                isLoading={!invalidPeriod && punches.isLoading}
                isError={punches.isError}
                isEmpty={data?.content?.length === 0}
                emptyMessage={
                  filters.review === 'PENDING'
                    ? 'Nenhuma ocorrência pendente de análise no período.'
                    : 'Nenhuma ocorrência no período.'
                }
              />
              {!invalidPeriod &&
                data?.content?.map((punch) => (
                  <TableRow key={punch.id}>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {formatLocalDateTime(punch.localDateTime)}
                      <div className="text-xs text-muted-foreground">NSR {punch.nsr}</div>
                    </TableCell>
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
                    <TableCell>
                      <PunchFlagBadges punch={punch} />
                    </TableCell>
                    <TableCell>
                      <RiskBadge punch={punch} />
                    </TableCell>
                    <TableCell>
                      <ReviewBadge punch={punch} />
                      {punch.review?.reviewerName && (
                        <div className="mt-1 text-xs text-muted-foreground">
                          {punch.review.reviewerName}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Analisar marcação NSR ${punch.nsr}`}
                        onClick={() => setSelected(punch)}
                      >
                        <ShieldCheckIcon />
                        {punch.review ? 'Revisar' : 'Analisar'}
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

      <ReviewDialog punch={selected} onOpenChange={() => setSelected(null)} />
    </div>
  )
}
