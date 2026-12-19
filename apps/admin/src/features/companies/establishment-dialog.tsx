import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { useForm } from 'react-hook-form'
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
import { ProblemError } from '@/lib/api/problem'
import { STATES, TIME_ZONES } from '@/lib/brazil'
import { formatCnpj, formatPostalCode } from '@/lib/format'
import { type Company, type Establishment, useSaveEstablishment } from './queries'

const schema = z.object({
  companyId: z.string().min(1, 'Selecione a empresa.'),
  name: z.string().trim().min(1, 'Informe o nome.').max(120),
  cnpj: z.string().trim(),
  addressLine: z.string().trim().min(1, 'Informe o endereço.').max(200),
  city: z.string().trim().min(1, 'Informe a cidade.').max(100),
  state: z.string().min(1, 'Selecione a UF.'),
  postalCode: z
    .string()
    .trim()
    .refine((value) => value === '' || /^\d{5}-?\d{3}$/.test(value), 'CEP inválido.'),
  timeZone: z.string().min(1, 'Selecione o fuso horário.'),
  status: z.enum(['ACTIVE', 'INACTIVE']),
})

type EstablishmentForm = z.infer<typeof schema>

type EstablishmentDialogProps = {
  open: boolean
  establishment: Establishment | null
  companies: Company[]
  onOpenChange: (open: boolean) => void
}

export function EstablishmentDialog({
  open,
  establishment,
  companies,
  onOpenChange,
}: EstablishmentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        {open && (
          <EstablishmentFormContent
            establishment={establishment}
            companies={companies}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function EstablishmentFormContent({
  establishment,
  companies,
  onDone,
}: {
  establishment: Establishment | null
  companies: Company[]
  onDone: () => void
}) {
  const save = useSaveEstablishment()
  const editing = Boolean(establishment)
  const activeCompanies = companies.filter(
    (company) => company.status === 'ACTIVE' || company.id === establishment?.companyId,
  )
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EstablishmentForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      companyId:
        establishment?.companyId ?? (activeCompanies.length === 1 ? activeCompanies[0]?.id : ''),
      name: establishment?.name ?? '',
      cnpj: formatCnpj(establishment?.cnpj),
      addressLine: establishment?.addressLine ?? '',
      city: establishment?.city ?? '',
      state: establishment?.state ?? '',
      postalCode: formatPostalCode(establishment?.postalCode),
      timeZone: establishment?.timeZone ?? 'America/Sao_Paulo',
      status: establishment?.status ?? 'ACTIVE',
    },
  })

  async function onSubmit(values: EstablishmentForm) {
    try {
      await save.mutateAsync({
        id: establishment?.id,
        input: {
          ...values,
          cnpj: values.cnpj || undefined,
          postalCode: values.postalCode || undefined,
        },
      })
      toast.success(editing ? 'Estabelecimento atualizado.' : 'Estabelecimento cadastrado.')
      onDone()
    } catch (error) {
      const problem = error instanceof ProblemError ? error.problem : {}
      const fieldErrors = problem.errors ?? {}
      if (problem.code === 'duplicate_cnpj') {
        fieldErrors.cnpj = problem.detail ?? 'CNPJ já cadastrado.'
      }
      const entries = Object.entries(fieldErrors)
      if (entries.length > 0) {
        for (const [field, message] of entries) {
          setError(field as keyof EstablishmentForm, { message })
        }
      } else {
        toast.error(error instanceof Error ? error.message : 'Não foi possível salvar.')
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{editing ? 'Editar estabelecimento' : 'Novo estabelecimento'}</DialogTitle>
        <DialogDescription>
          O fuso horário define a hora legal das marcações deste estabelecimento.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="companyId" label="Empresa" error={errors.companyId?.message}>
          <NativeSelect
            id="companyId"
            disabled={editing}
            aria-invalid={Boolean(errors.companyId)}
            {...register('companyId')}
          >
            <option value="">Selecione</option>
            {activeCompanies.map((company) => (
              <option key={company.id} value={company.id}>
                {company.tradeName || company.legalName}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="name" label="Nome" error={errors.name?.message}>
          <Input id="name" aria-invalid={Boolean(errors.name)} {...register('name')} />
        </FormField>
        <FormField id="establishment-cnpj" label="CNPJ (opcional)" error={errors.cnpj?.message}>
          <Input
            id="establishment-cnpj"
            aria-invalid={Boolean(errors.cnpj)}
            placeholder="00.000.000/0000-00"
            {...register('cnpj')}
          />
        </FormField>
        <FormField id="postalCode" label="CEP" error={errors.postalCode?.message}>
          <Input
            id="postalCode"
            inputMode="numeric"
            aria-invalid={Boolean(errors.postalCode)}
            placeholder="00000-000"
            {...register('postalCode')}
          />
        </FormField>
        <FormField
          id="addressLine"
          label="Endereço"
          error={errors.addressLine?.message}
          className="sm:col-span-2"
        >
          <Input
            id="addressLine"
            aria-invalid={Boolean(errors.addressLine)}
            {...register('addressLine')}
          />
        </FormField>
        <FormField id="city" label="Cidade" error={errors.city?.message}>
          <Input id="city" aria-invalid={Boolean(errors.city)} {...register('city')} />
        </FormField>
        <FormField id="state" label="UF" error={errors.state?.message}>
          <NativeSelect id="state" aria-invalid={Boolean(errors.state)} {...register('state')}>
            <option value="">Selecione</option>
            {STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="timeZone" label="Fuso horário" error={errors.timeZone?.message}>
          <NativeSelect id="timeZone" {...register('timeZone')}>
            {TIME_ZONES.map((zone) => (
              <option key={zone.value} value={zone.value}>
                {zone.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        {editing && (
          <FormField id="establishment-status" label="Situação">
            <NativeSelect id="establishment-status" {...register('status')}>
              <option value="ACTIVE">Ativo</option>
              <option value="INACTIVE">Inativo</option>
            </NativeSelect>
          </FormField>
        )}
      </div>
      <DialogFooter>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Loader2Icon className="animate-spin" />}
          Salvar
        </Button>
      </DialogFooter>
    </form>
  )
}
