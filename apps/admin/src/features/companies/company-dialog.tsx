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
import { formatCnpj } from '@/lib/format'
import { type Company, useSaveCompany } from './queries'

const schema = z.object({
  legalName: z.string().trim().min(1, 'Informe a razão social.').max(160),
  tradeName: z.string().trim().max(160),
  cnpj: z.string().trim().min(1, 'Informe o CNPJ.'),
  status: z.enum(['ACTIVE', 'INACTIVE']),
})

type CompanyForm = z.infer<typeof schema>

type CompanyDialogProps = {
  open: boolean
  company: Company | null
  onOpenChange: (open: boolean) => void
}

export function CompanyDialog({ open, company, onOpenChange }: CompanyDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {open && <CompanyFormContent company={company} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function CompanyFormContent({ company, onDone }: { company: Company | null; onDone: () => void }) {
  const save = useSaveCompany()
  const editing = Boolean(company)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<CompanyForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      legalName: company?.legalName ?? '',
      tradeName: company?.tradeName ?? '',
      cnpj: formatCnpj(company?.cnpj),
      status: company?.status ?? 'ACTIVE',
    },
  })

  async function onSubmit(values: CompanyForm) {
    try {
      await save.mutateAsync({ id: company?.id, input: values })
      toast.success(editing ? 'Empresa atualizada.' : 'Empresa cadastrada.')
      onDone()
    } catch (error) {
      const problem = error instanceof ProblemError ? error.problem : {}
      if (problem.code === 'duplicate_cnpj' || problem.errors?.cnpj) {
        setError('cnpj', { message: problem.errors?.cnpj ?? problem.detail })
      } else {
        toast.error(error instanceof Error ? error.message : 'Não foi possível salvar.')
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{editing ? 'Editar empresa' : 'Nova empresa'}</DialogTitle>
        <DialogDescription>Dados do empregador usados nos registros de ponto.</DialogDescription>
      </DialogHeader>
      <FormField id="legalName" label="Razão social" error={errors.legalName?.message}>
        <Input id="legalName" aria-invalid={Boolean(errors.legalName)} {...register('legalName')} />
      </FormField>
      <FormField id="tradeName" label="Nome fantasia" error={errors.tradeName?.message}>
        <Input id="tradeName" {...register('tradeName')} />
      </FormField>
      <FormField
        id="cnpj"
        label="CNPJ"
        error={errors.cnpj?.message}
        description={editing ? 'O CNPJ não pode ser alterado.' : 'Aceita o formato alfanumérico.'}
      >
        <Input
          id="cnpj"
          disabled={editing}
          aria-invalid={Boolean(errors.cnpj)}
          placeholder="00.000.000/0000-00"
          {...register('cnpj')}
        />
      </FormField>
      {editing && (
        <FormField id="status" label="Situação">
          <NativeSelect id="status" {...register('status')}>
            <option value="ACTIVE">Ativa</option>
            <option value="INACTIVE">Inativa</option>
          </NativeSelect>
        </FormField>
      )}
      <DialogFooter>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Loader2Icon className="animate-spin" />}
          Salvar
        </Button>
      </DialogFooter>
    </form>
  )
}
