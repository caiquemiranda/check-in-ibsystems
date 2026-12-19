import { CheckIcon, Loader2Icon, SmartphoneIcon, XIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { problemMessage } from '@/lib/api/problem'
import { formatInstant } from '@/lib/format'
import { type Device, type Employee, useDeviceAction, useDevices } from './queries'

const platformLabels = { ANDROID: 'Android', IOS: 'iOS', WEB: 'Navegador' } as const

const statusBadges = {
  ACTIVE: <Badge className="bg-accent text-brand-deep">Confirmado</Badge>,
  PENDING: (
    <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
      Aguardando confirmação
    </Badge>
  ),
  REVOKED: <Badge variant="secondary">Revogado</Badge>,
} as const

const statusOrder = { ACTIVE: 0, PENDING: 1, REVOKED: 2 } as const

function sortDevices(devices: Device[]): Device[] {
  return [...devices].sort(
    (a, b) =>
      statusOrder[a.status ?? 'PENDING'] - statusOrder[b.status ?? 'PENDING'] ||
      (b.createdAt ?? '').localeCompare(a.createdAt ?? ''),
  )
}

type DevicesDialogProps = {
  employee: Employee | null
  canManage: boolean
  onOpenChange: (open: boolean) => void
}

export function DevicesDialog({ employee, canManage, onOpenChange }: DevicesDialogProps) {
  return (
    <Dialog open={Boolean(employee)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {employee && <DevicesContent employee={employee} canManage={canManage} />}
      </DialogContent>
    </Dialog>
  )
}

function DevicesContent({ employee, canManage }: { employee: Employee; canManage: boolean }) {
  const devices = useDevices(employee.id)
  const action = useDeviceAction()
  const [confirming, setConfirming] = useState<{ device: Device; action: 'approve' | 'revoke' }>()
  const sorted = sortDevices(devices.data ?? [])
  const current = sorted.filter((device) => device.status !== 'REVOKED')
  const revoked = sorted.filter((device) => device.status === 'REVOKED')

  async function run(device: Device, kind: 'approve' | 'revoke') {
    try {
      await action.mutateAsync({ id: device.id!, action: kind })
      toast.success(kind === 'approve' ? 'Aparelho confirmado.' : 'Aparelho revogado.')
      setConfirming(undefined)
    } catch (error) {
      toast.error(problemMessage(error))
    }
  }

  function renderDevice(device: Device) {
    const pendingConfirmation = confirming?.device.id === device.id ? confirming : undefined
    return (
      <li key={device.id} className="space-y-3 rounded-lg border p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <SmartphoneIcon className="mt-0.5 size-5 text-muted-foreground" aria-hidden />
            <div className="space-y-1">
              <p className="font-medium">
                {device.model ?? 'Modelo não informado'} ·{' '}
                {platformLabels[device.platform ?? 'WEB']}
                {device.appVersion && (
                  <span className="text-muted-foreground"> · app {device.appVersion}</span>
                )}
              </p>
              <p className="text-xs text-muted-foreground">
                Vinculado em {formatInstant(device.createdAt)}
              </p>
              <p className="text-xs text-muted-foreground">
                Último acesso: {formatInstant(device.lastSeenAt)}
              </p>
            </div>
          </div>
          {statusBadges[device.status ?? 'PENDING']}
        </div>

        {canManage && device.status !== 'REVOKED' && !pendingConfirmation && (
          <div className="flex justify-end gap-2">
            {device.status === 'PENDING' && (
              <Button size="sm" onClick={() => setConfirming({ device, action: 'approve' })}>
                <CheckIcon />
                Confirmar aparelho
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => setConfirming({ device, action: 'revoke' })}
            >
              <XIcon />
              Revogar
            </Button>
          </div>
        )}

        {pendingConfirmation && (
          <div
            role="alertdialog"
            aria-label="Confirmar ação"
            className="space-y-3 rounded-md bg-muted p-3 text-sm"
          >
            <p>
              {pendingConfirmation.action === 'approve'
                ? 'Confirmar este aparelho? O aparelho confirmado atual, se houver, será revogado.'
                : 'Revogar este aparelho? O funcionário será desconectado e não poderá registrar o ponto por ele.'}
            </p>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="ghost" onClick={() => setConfirming(undefined)}>
                Cancelar
              </Button>
              <Button
                size="sm"
                variant={pendingConfirmation.action === 'revoke' ? 'destructive' : 'default'}
                disabled={action.isPending}
                onClick={() => void run(device, pendingConfirmation.action)}
              >
                {action.isPending && <Loader2Icon className="animate-spin" />}
                {pendingConfirmation.action === 'approve' ? 'Confirmar' : 'Revogar aparelho'}
              </Button>
            </div>
          </div>
        )}
      </li>
    )
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Aparelhos de {employee.fullName}</DialogTitle>
        <DialogDescription>
          Cada funcionário tem um aparelho confirmado por vez. Confirmar um novo aparelho revoga o
          anterior; revogar encerra as sessões e bloqueia novas marcações por ele.
        </DialogDescription>
      </DialogHeader>

      {devices.isLoading && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2Icon className="size-4 animate-spin" aria-hidden />
          Carregando aparelhos…
        </p>
      )}
      {devices.isError && (
        <p className="text-sm text-destructive">Não foi possível carregar os aparelhos.</p>
      )}
      {devices.data?.length === 0 && (
        <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          Nenhum aparelho vinculado. O vínculo é criado no primeiro acesso pelo aplicativo.
        </p>
      )}

      {current.length > 0 && <ul className="space-y-3">{current.map(renderDevice)}</ul>}

      {revoked.length > 0 && (
        <details className="group space-y-3">
          <summary className="cursor-pointer text-sm text-muted-foreground select-none">
            {revoked.length === 1 ? '1 aparelho revogado' : `${revoked.length} aparelhos revogados`}
          </summary>
          <ul className="mt-3 space-y-3">{revoked.map(renderDevice)}</ul>
        </details>
      )}
    </>
  )
}
