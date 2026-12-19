import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { FormField } from '@/components/form-field'
import { TableState } from '@/components/table-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { ProblemError } from '@/lib/api/problem'
import { formatPeriod, todayIso } from '@/lib/format'
import {
  type Assignment,
  type WorkLocation,
  useAssign,
  useAssignments,
  useEndAssignment,
} from './queries'

type AssignmentsDialogProps = {
  location: WorkLocation | null
  canEdit: boolean
  onOpenChange: (open: boolean) => void
}

export function AssignmentsDialog({ location, canEdit, onOpenChange }: AssignmentsDialogProps) {
  return (
    <Dialog open={Boolean(location)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-3xl">
        {location && <AssignmentsContent location={location} canEdit={canEdit} />}
      </DialogContent>
    </Dialog>
  )
}

function AssignmentsContent({ location, canEdit }: { location: WorkLocation; canEdit: boolean }) {
  const assignments = useAssignments(location.id)
  const [ending, setEnding] = useState<Assignment | null>(null)
  const columns = canEdit ? 4 : 3

  return (
    <div className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Vínculos de {location.name}</DialogTitle>
        <DialogDescription>
          Somente funcionários com vínculo vigente podem registrar ponto neste local.
        </DialogDescription>
      </DialogHeader>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Funcionário</TableHead>
            <TableHead>Vigência</TableHead>
            <TableHead>Situação</TableHead>
            {canEdit && <TableHead className="w-24" aria-label="Ações" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableState
            columns={columns}
            isLoading={assignments.isLoading}
            isError={assignments.isError}
            isEmpty={assignments.data?.length === 0}
            emptyMessage="Nenhum funcionário vinculado a este local."
          />
          {assignments.data?.map((assignment) => (
            <TableRow key={assignment.id}>
              <TableCell>
                <span className="font-medium">{assignment.employeeName}</span>
                <span className="block text-xs text-muted-foreground">
                  Matrícula {assignment.employeeRegistration}
                </span>
              </TableCell>
              <TableCell className="tabular-nums">
                {formatPeriod(assignment.validFrom, assignment.validUntil)}
              </TableCell>
              <TableCell>
                <AssignmentStatus assignment={assignment} />
              </TableCell>
              {canEdit && (
                <TableCell className="text-right">
                  {isOpen(assignment) && (
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Encerrar vínculo de ${assignment.employeeName}`}
                      onClick={() => setEnding(assignment)}
                    >
                      Encerrar
                    </Button>
                  )}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {canEdit && ending && (
        <EndAssignmentForm key={ending.id} assignment={ending} onDone={() => setEnding(null)} />
      )}
      {canEdit && !ending && location.status === 'ACTIVE' && (
        <AssignForm workLocationId={location.id ?? ''} />
      )}
    </div>
  )
}

function isOpen(assignment: Assignment) {
  return !assignment.validUntil || assignment.validUntil >= todayIso()
}

function AssignmentStatus({ assignment }: { assignment: Assignment }) {
  if (assignment.active) {
    return <Badge className="bg-accent text-brand-deep">Vigente</Badge>
  }
  if ((assignment.validFrom ?? '') > todayIso()) {
    return <Badge variant="outline">Agendado</Badge>
  }
  return <Badge variant="secondary">Encerrado</Badge>
}

const assignSchema = z
  .object({
    employeeId: z.string().min(1, 'Selecione o funcionário.'),
    validFrom: z.string().min(1, 'Informe o início.'),
    validUntil: z.string(),
  })
  .refine((values) => !values.validUntil || values.validUntil >= values.validFrom, {
    path: ['validUntil'],
    message: 'O fim deve ser igual ou posterior ao início.',
  })

type AssignForm = z.infer<typeof assignSchema>

function AssignForm({ workLocationId }: { workLocationId: string }) {
  const employees = useActiveEmployees()
  const assign = useAssign()
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<AssignForm>({
    resolver: zodResolver(assignSchema),
    defaultValues: { employeeId: '', validFrom: todayIso(), validUntil: '' },
  })

  async function onSubmit(values: AssignForm) {
    try {
      await assign.mutateAsync({
        employeeId: values.employeeId,
        workLocationId,
        validFrom: values.validFrom,
        validUntil: values.validUntil || undefined,
      })
      toast.success('Funcionário vinculado ao local.')
      reset({ employeeId: '', validFrom: todayIso(), validUntil: '' })
    } catch (error) {
      const problem = error instanceof ProblemError ? error.problem : {}
      const message = error instanceof Error ? error.message : undefined
      if (problem.code === 'invalid_period') {
        setError('validUntil', { message })
      } else if (problem.code === 'overlapping_assignment' || problem.code === 'unknown_employee') {
        setError('employeeId', { message })
      } else {
        toast.error(message ?? 'Não foi possível vincular.')
      }
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-labelledby="assign-title"
      className="grid gap-4 rounded-lg border bg-muted/40 p-4"
    >
      <h3 id="assign-title" className="text-sm font-medium">
        Vincular funcionário
      </h3>
      <div className="grid gap-4 sm:grid-cols-[1fr_10rem_10rem]">
        <FormField id="assign-employee" label="Funcionário" error={errors.employeeId?.message}>
          <NativeSelect
            id="assign-employee"
            aria-invalid={Boolean(errors.employeeId)}
            {...register('employeeId')}
          >
            <option value="">Selecione</option>
            {employees.data?.map((employee) => (
              <option key={employee.id} value={employee.id}>
                {employee.fullName} · {employee.registration}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="assign-from" label="Início" error={errors.validFrom?.message}>
          <Input
            id="assign-from"
            type="date"
            aria-invalid={Boolean(errors.validFrom)}
            {...register('validFrom')}
          />
        </FormField>
        <FormField id="assign-until" label="Fim (opcional)" error={errors.validUntil?.message}>
          <Input
            id="assign-until"
            type="date"
            aria-invalid={Boolean(errors.validUntil)}
            {...register('validUntil')}
          />
        </FormField>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={assign.isPending}>
          {assign.isPending && <Loader2Icon className="animate-spin" />}
          Vincular
        </Button>
      </div>
    </form>
  )
}

function EndAssignmentForm({ assignment, onDone }: { assignment: Assignment; onDone: () => void }) {
  const end = useEndAssignment()
  const minimum = assignment.validFrom ?? todayIso()
  const [validUntil, setValidUntil] = useState(minimum > todayIso() ? minimum : todayIso())
  const [error, setError] = useState<string>()

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    try {
      await end.mutateAsync({ id: assignment.id ?? '', validUntil })
      toast.success('Vínculo encerrado.')
      onDone()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Não foi possível encerrar.')
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      aria-labelledby="end-title"
      className="grid gap-4 rounded-lg border bg-muted/40 p-4"
    >
      <h3 id="end-title" className="text-sm font-medium">
        Encerrar vínculo de {assignment.employeeName}
      </h3>
      <FormField
        id="end-date"
        label="Último dia de vigência"
        error={error}
        description="A partir do dia seguinte o funcionário não poderá registrar ponto neste local."
      >
        <Input
          id="end-date"
          type="date"
          min={minimum}
          value={validUntil}
          aria-invalid={Boolean(error)}
          onChange={(event) => setValidUntil(event.target.value)}
        />
      </FormField>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={end.isPending}>
          {end.isPending && <Loader2Icon className="animate-spin" />}
          Encerrar vínculo
        </Button>
      </div>
    </form>
  )
}
