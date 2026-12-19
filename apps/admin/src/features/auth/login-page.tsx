import { zodResolver } from '@hookform/resolvers/zod'
import logo from '@brand/ibsystems-logo.svg'
import { CircleAlertIcon, Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { z } from 'zod'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from './auth-context'

const schema = z.object({
  identifier: z.string().trim().min(1, 'Informe o CPF ou a matrícula.').max(32),
  password: z.string().min(1, 'Informe a senha.').max(128),
})

type LoginForm = z.infer<typeof schema>

export function LoginPage() {
  const { status, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(schema) })

  const destination = (location.state as { from?: string } | null)?.from ?? '/'

  if (status === 'authenticated') {
    return <Navigate to={destination} replace />
  }

  async function onSubmit(values: LoginForm) {
    setError(null)
    const result = await login(values.identifier, values.password)
    if (result.ok) {
      navigate(destination, { replace: true })
    } else {
      setError(result.message)
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="items-center gap-4 text-center">
          <img src={logo} alt="IBSystems" className="mx-auto h-9" />
          <div className="space-y-1">
            <CardTitle className="text-xl">
              <h1>Painel administrativo</h1>
            </CardTitle>
            <CardDescription>Entre com seu CPF ou matrícula.</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
            {error && (
              <Alert variant="destructive">
                <CircleAlertIcon />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="identifier">CPF ou matrícula</Label>
              <Input
                id="identifier"
                autoComplete="username"
                autoFocus
                aria-invalid={Boolean(errors.identifier)}
                aria-describedby={errors.identifier ? 'identifier-error' : undefined}
                className="h-11"
                {...register('identifier')}
              />
              {errors.identifier && (
                <p id="identifier-error" className="text-sm text-destructive">
                  {errors.identifier.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : undefined}
                className="h-11"
                {...register('password')}
              />
              {errors.password && (
                <p id="password-error" className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>
            <Button type="submit" className="h-11 w-full text-base" disabled={isSubmitting}>
              {isSubmitting && <Loader2Icon className="animate-spin" />}
              Entrar
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Esqueceu a senha? Solicite a redefinição ao administrador do sistema.
            </p>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
