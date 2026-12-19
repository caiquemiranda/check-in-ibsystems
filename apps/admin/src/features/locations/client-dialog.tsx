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
import { type Client, useSaveClient } from './queries'

const schema = z.object({
  name: z.string().trim().min(1, 'Informe o nome do cliente.').max(160),
  cnpj: z.string().trim(),
  status: z.enum(['ACTIVE', 'INACTIVE']),
})

type ClientForm = z.infer<typeof schema>

type ClientDialogProps = {
  open: boolean
  client: Client | null
  onOpenChange: (open: boolean) => void
}

export function ClientDialog({ open, client, onOpenChange }: ClientDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {open && <ClientFormContent client={client} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function ClientFormContent({ client, onDone }: { client: Client | null; onDone: () => void }) {
  const save = useSaveClient()
  const editing = Boolean(client)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ClientForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: client?.name ?? '',
      cnpj: formatCnpj(client?.cnpj),
      status: client?.status ?? 'ACTIVE',
    },
  })

  async function onSubmit(values: ClientForm) {
    try {
      await save.mutateAsync({
        id: client?.id,
        input: { name: values.name, cnpj: values.cnpj || undefined, status: values.status },
      })
      toast.success(editing ? 'Cliente atualizado.' : 'Cliente cadastrado.')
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
        <DialogTitle>{editing ? 'Editar cliente' : 'Novo cliente'}</DialogTitle>
        <DialogDescription>
          Contratante dos serviços prestados nos locais de trabalho externos.
        </DialogDescription>
      </DialogHeader>
      <FormField id="client-name" label="Nome" error={errors.name?.message}>
        <Input id="client-name" aria-invalid={Boolean(errors.name)} {...register('name')} />
      </FormField>
      <FormField id="client-cnpj" label="CNPJ (opcional)" error={errors.cnpj?.message}>
        <Input
          id="client-cnpj"
          placeholder="00.000.000/0000-00"
          aria-invalid={Boolean(errors.cnpj)}
          {...register('cnpj')}
        />
      </FormField>
      {editing && (
        <FormField id="client-status" label="Situação">
          <NativeSelect id="client-status" {...register('status')}>
            <option value="ACTIVE">Ativo</option>
            <option value="INACTIVE">Inativo</option>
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
