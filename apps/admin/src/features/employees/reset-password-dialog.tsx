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
import { type Employee, useResetPassword } from './queries'

const schema = z
  .object({
    password: z.string().min(8, 'A senha deve ter pelo menos 8 caracteres.').max(128),
    confirmation: z.string(),
  })
  .refine((values) => values.password === values.confirmation, {
    path: ['confirmation'],
    message: 'As senhas não conferem.',
  })

type ResetPasswordForm = z.infer<typeof schema>

type ResetPasswordDialogProps = {
  employee: Employee | null
  onOpenChange: (open: boolean) => void
}

export function ResetPasswordDialog({ employee, onOpenChange }: ResetPasswordDialogProps) {
  return (
    <Dialog open={Boolean(employee)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {employee && <ResetPasswordForm employee={employee} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function ResetPasswordForm({ employee, onDone }: { employee: Employee; onDone: () => void }) {
  const reset = useResetPassword()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ResetPasswordForm>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmation: '' },
  })

  async function onSubmit(values: ResetPasswordForm) {
    try {
      await reset.mutateAsync({ id: employee.id!, password: values.password })
      toast.success('Senha redefinida. As sessões abertas foram encerradas.')
      onDone()
    } catch (error) {
      setError('password', { message: error instanceof Error ? error.message : undefined })
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Redefinir senha</DialogTitle>
        <DialogDescription>
          {employee.fullName} precisará entrar novamente em todos os aparelhos.
        </DialogDescription>
      </DialogHeader>
      <FormField id="new-password" label="Nova senha" error={errors.password?.message}>
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.password)}
          {...register('password')}
        />
      </FormField>
      <FormField
        id="confirmation"
        label="Confirme a nova senha"
        error={errors.confirmation?.message}
      >
        <Input
          id="confirmation"
          type="password"
          autoComplete="new-password"
          aria-invalid={Boolean(errors.confirmation)}
          {...register('confirmation')}
        />
      </FormField>
      <DialogFooter>
        <Button type="submit" disabled={reset.isPending}>
          {reset.isPending && <Loader2Icon className="animate-spin" />}
          Redefinir senha
        </Button>
      </DialogFooter>
    </form>
  )
}
