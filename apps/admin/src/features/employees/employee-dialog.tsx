import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { type FieldPath, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { FormField } from '@/components/form-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import type { Establishment } from '@/features/companies/queries'
import { ProblemError } from '@/lib/api/problem'
import { formatCpf, formatPis, onlyDigits } from '@/lib/format'
import {
  type Employee,
  useCreateEmployee,
  useSupervisorOptions,
  useUpdateEmployee,
} from './queries'

const PROBLEM_FIELDS: Record<string, FieldPath<EmployeeForm>> = {
  duplicate_cpf: 'cpf',
  duplicate_registration: 'registration',
  duplicate_pis: 'pis',
  unknown_establishment: 'establishmentId',
  invalid_supervisor: 'supervisorId',
  weak_password: 'initialPassword',
}

const today = () => new Date().toISOString().slice(0, 10)

const schema = z.object({
  fullName: z.string().trim().min(1, 'Informe o nome completo.').max(160),
  cpf: z.string().trim(),
  registration: z
    .string()
    .trim()
    .min(1, 'Informe a matrícula.')
    .max(32)
    .regex(/^[A-Za-z0-9.-]+$/, 'Use apenas letras, números, ponto e hífen.'),
  pis: z.string().trim(),
  jobTitle: z.string().trim().min(1, 'Informe o cargo.').max(100),
  department: z.string().trim().max(100),
  admissionDate: z
    .string()
    .min(1, 'Informe a data de admissão.')
    .refine((value) => value <= today(), 'A admissão não pode ser futura.'),
  establishmentId: z.string().min(1, 'Selecione o estabelecimento.'),
  supervisorId: z.string(),
  initialPassword: z.string(),
  status: z.enum(['ACTIVE', 'INACTIVE']),
})

type EmployeeForm = z.infer<typeof schema>

type EmployeeDialogProps = {
  open: boolean
  employee: Employee | null
  establishments: Establishment[]
  onOpenChange: (open: boolean) => void
}

export function EmployeeDialog({
  open,
  employee,
  establishments,
  onOpenChange,
}: EmployeeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        {open && (
          <EmployeeFormContent
            employee={employee}
            establishments={establishments}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function EmployeeFormContent({
  employee,
  establishments,
  onDone,
}: {
  employee: Employee | null
  establishments: Establishment[]
  onDone: () => void
}) {
  const editing = Boolean(employee)
  const create = useCreateEmployee()
  const update = useUpdateEmployee()
  const supervisors = useSupervisorOptions()
  const pending = create.isPending || update.isPending
  const availableEstablishments = establishments.filter(
    (establishment) =>
      establishment.status === 'ACTIVE' || establishment.id === employee?.establishmentId,
  )
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EmployeeForm>({
    resolver: zodResolver(
      schema.superRefine((values, context) => {
        if (!editing && onlyDigits(values.cpf).length !== 11) {
          context.addIssue({ code: 'custom', path: ['cpf'], message: 'Informe um CPF válido.' })
        }
        if (!editing && values.initialPassword.length < 8) {
          context.addIssue({
            code: 'custom',
            path: ['initialPassword'],
            message: 'A senha deve ter pelo menos 8 caracteres.',
          })
        }
      }),
    ),
    defaultValues: {
      fullName: employee?.fullName ?? '',
      cpf: formatCpf(employee?.cpf),
      registration: employee?.registration ?? '',
      pis: formatPis(employee?.pis),
      jobTitle: employee?.jobTitle ?? '',
      department: employee?.department ?? '',
      admissionDate: employee?.admissionDate ?? '',
      establishmentId:
        employee?.establishmentId ??
        (availableEstablishments.length === 1 ? availableEstablishments[0]?.id : ''),
      supervisorId: employee?.supervisorId ?? '',
      initialPassword: '',
      status: employee?.status ?? 'ACTIVE',
    },
  })

  async function onSubmit(values: EmployeeForm) {
    const common = {
      fullName: values.fullName,
      registration: values.registration,
      pis: values.pis || undefined,
      jobTitle: values.jobTitle,
      department: values.department || undefined,
      admissionDate: values.admissionDate,
      establishmentId: values.establishmentId,
      supervisorId: values.supervisorId || undefined,
    }
    try {
      if (employee?.id) {
        await update.mutateAsync({ id: employee.id, input: { ...common, status: values.status } })
        toast.success('Funcionário atualizado.')
      } else {
        await create.mutateAsync({
          ...common,
          cpf: values.cpf,
          initialPassword: values.initialPassword,
        })
        toast.success('Funcionário cadastrado. O acesso ao aplicativo já está liberado.')
      }
      onDone()
    } catch (error) {
      const problem = error instanceof ProblemError ? error.problem : {}
      const field = problem.code ? PROBLEM_FIELDS[problem.code] : undefined
      const fieldErrors = Object.entries(problem.errors ?? {})
      if (field) {
        setError(field, { message: error instanceof Error ? error.message : undefined })
      } else if (fieldErrors.length > 0) {
        for (const [name, message] of fieldErrors) {
          setError(name as FieldPath<EmployeeForm>, { message })
        }
      } else {
        toast.error(error instanceof Error ? error.message : 'Não foi possível salvar.')
      }
    }
  }

  const supervisorOptions = (supervisors.data ?? []).filter((option) => option.id !== employee?.id)

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{editing ? 'Editar funcionário' : 'Novo funcionário'}</DialogTitle>
        <DialogDescription>
          {editing
            ? 'O CPF não pode ser alterado após o cadastro.'
            : 'O cadastro cria o acesso ao aplicativo com a matrícula ou o CPF e a senha inicial.'}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="fullName"
          label="Nome completo"
          error={errors.fullName?.message}
          className="sm:col-span-2"
        >
          <Input id="fullName" aria-invalid={Boolean(errors.fullName)} {...register('fullName')} />
        </FormField>
        <FormField id="cpf" label="CPF" error={errors.cpf?.message}>
          <Input
            id="cpf"
            inputMode="numeric"
            disabled={editing}
            placeholder="000.000.000-00"
            aria-invalid={Boolean(errors.cpf)}
            {...register('cpf')}
          />
        </FormField>
        <FormField id="registration" label="Matrícula" error={errors.registration?.message}>
          <Input
            id="registration"
            aria-invalid={Boolean(errors.registration)}
            {...register('registration')}
          />
        </FormField>
        <FormField id="pis" label="PIS (opcional)" error={errors.pis?.message}>
          <Input
            id="pis"
            inputMode="numeric"
            placeholder="000.00000.00-0"
            aria-invalid={Boolean(errors.pis)}
            {...register('pis')}
          />
        </FormField>
        <FormField
          id="admissionDate"
          label="Data de admissão"
          error={errors.admissionDate?.message}
        >
          <Input
            id="admissionDate"
            type="date"
            max={today()}
            aria-invalid={Boolean(errors.admissionDate)}
            {...register('admissionDate')}
          />
        </FormField>
        <FormField id="jobTitle" label="Cargo" error={errors.jobTitle?.message}>
          <Input id="jobTitle" aria-invalid={Boolean(errors.jobTitle)} {...register('jobTitle')} />
        </FormField>
        <FormField
          id="department"
          label="Departamento (opcional)"
          error={errors.department?.message}
        >
          <Input id="department" {...register('department')} />
        </FormField>
        <FormField
          id="establishmentId"
          label="Estabelecimento"
          error={errors.establishmentId?.message}
        >
          <NativeSelect
            id="establishmentId"
            aria-invalid={Boolean(errors.establishmentId)}
            {...register('establishmentId')}
          >
            <option value="">Selecione</option>
            {availableEstablishments.map((establishment) => (
              <option key={establishment.id} value={establishment.id}>
                {establishment.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField
          id="supervisorId"
          label="Supervisor (opcional)"
          error={errors.supervisorId?.message}
        >
          <NativeSelect id="supervisorId" {...register('supervisorId')}>
            <option value="">Sem supervisor</option>
            {supervisorOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.fullName}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        {editing ? (
          <FormField id="employee-status" label="Situação">
            <NativeSelect id="employee-status" {...register('status')}>
              <option value="ACTIVE">Ativo</option>
              <option value="INACTIVE">Inativo (bloqueia o acesso)</option>
            </NativeSelect>
          </FormField>
        ) : (
          <FormField
            id="initialPassword"
            label="Senha inicial"
            error={errors.initialPassword?.message}
            description="Mínimo de 8 caracteres, com letras e números, sem o CPF ou a matrícula."
            className="sm:col-span-2"
          >
            <Input
              id="initialPassword"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.initialPassword)}
              {...register('initialPassword')}
            />
          </FormField>
        )}
      </div>
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending && <Loader2Icon className="animate-spin" />}
          Salvar
        </Button>
      </DialogFooter>
    </form>
  )
}
