import { CircleCheckIcon, CircleXIcon, Loader2Icon } from 'lucide-react'
import { useState } from 'react'
import { FormField } from '@/components/form-field'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { formatDistance, parseDecimal } from '@/lib/format'
import { cn } from '@/lib/utils'
import { type WorkLocation, useGeofenceCheck } from './queries'

type GeofenceDialogProps = {
  location: WorkLocation | null
  onOpenChange: (open: boolean) => void
}

export function GeofenceDialog({ location, onOpenChange }: GeofenceDialogProps) {
  return (
    <Dialog open={Boolean(location)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {location && <GeofenceContent location={location} />}
      </DialogContent>
    </Dialog>
  )
}

function GeofenceContent({ location }: { location: WorkLocation }) {
  const check = useGeofenceCheck()
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [error, setError] = useState<string>()

  function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    const lat = parseDecimal(latitude)
    const lng = parseDecimal(longitude)
    if (
      !Number.isFinite(lat) ||
      Math.abs(lat) > 90 ||
      !Number.isFinite(lng) ||
      Math.abs(lng) > 180
    ) {
      setError('Informe uma latitude entre -90 e 90 e uma longitude entre -180 e 180.')
      return
    }
    setError(undefined)
    check.mutate({ id: location.id ?? '', latitude: lat, longitude: lng })
  }

  function onPaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const match = event.clipboardData
      .getData('text')
      .match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*$/)
    if (match?.[1] && match[2]) {
      event.preventDefault()
      setLatitude(match[1])
      setLongitude(match[2])
    }
  }

  const result = check.data

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Testar cerca de {location.name}</DialogTitle>
        <DialogDescription>
          Informe uma coordenada para conferir se uma marcação feita ali seria aceita. Raio
          configurado: {location.radiusMeters} m.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="test-latitude" label="Latitude" error={error}>
          <Input
            id="test-latitude"
            inputMode="decimal"
            value={latitude}
            aria-invalid={Boolean(error)}
            onPaste={onPaste}
            onChange={(event) => setLatitude(event.target.value)}
          />
        </FormField>
        <FormField id="test-longitude" label="Longitude">
          <Input
            id="test-longitude"
            inputMode="decimal"
            value={longitude}
            onChange={(event) => setLongitude(event.target.value)}
          />
        </FormField>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={check.isPending}>
          {check.isPending && <Loader2Icon className="animate-spin" />}
          Verificar
        </Button>
      </div>
      {result && (
        <div
          role="status"
          className={cn(
            'flex items-start gap-3 rounded-lg border p-4 text-sm',
            result.inside
              ? 'border-brand-teal/30 bg-accent text-brand-deep'
              : 'border-destructive/30 bg-destructive/5 text-destructive',
          )}
        >
          {result.inside ? (
            <CircleCheckIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          ) : (
            <CircleXIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          )}
          <p>
            <span className="font-medium">
              {result.inside ? 'Dentro da cerca' : 'Fora da cerca'}
            </span>
            {': '}
            {formatDistance(result.distanceMeters)} do centro, para um raio de {result.radiusMeters}{' '}
            m.
          </p>
        </div>
      )}
      {check.isError && (
        <p role="alert" className="text-sm text-destructive">
          {check.error.message}
        </p>
      )}
    </form>
  )
}
