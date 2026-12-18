import logo from '@brand/ibsystems-logo.svg'
import { Button } from '@/components/ui/button'

export function App() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6">
      <img src={logo} alt="IBSystems" className="h-10" />
      <Button>Check-in IBSystems</Button>
    </main>
  )
}
