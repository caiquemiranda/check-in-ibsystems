import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/auth-context'

export function HomePage() {
  const { user, logout } = useAuth()

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-semibold">Olá, {user?.name}</h1>
      <Button variant="outline" onClick={() => void logout()}>
        Sair
      </Button>
    </main>
  )
}
