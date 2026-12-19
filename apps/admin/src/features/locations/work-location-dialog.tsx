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
import { ProblemError } from '@/lib/api/problem'
import { STATES } from '@/lib/brazil'
import { parseDecimal, todayIso } from '@/lib/format'
import { type Client, type WorkLocation, useSaveWorkLocation } from './queries'

const coordinate = (limit: number, label: string) =>
  z
    .string()
    .trim()
    .min(1, `Informe a ${label}.`)
    .refine((value) => {
      const parsed = parseDecimal(value)
      return Number.isFinite(parsed) && Math.abs(parsed) <= limit
    }, `Informe uma ${label} entre -${limit} e ${limit}.`)

const schema = z
  .object({
    clientId: z.string().min(1, 'Selecione o cliente.'),
    name: z.string().trim().min(1, 'Informe o nome do local.').max(160),
    addressLine: z.string().trim().min(1, 'Informe o endereço.').max(200),
    city: z.string().trim().min(1, 'Informe a cidade.').max(100),
    state: z.string().length(2, 'Selecione a UF.'),
    latitude: coordinate(90, 'latitude'),
    longitude: coordinate(180, 'longitude'),
    radiusMeters: z
      .string()
      .trim()
      .refine((value) => {
        const parsed = Number(value)
        return Number.isInteger(parsed) && parsed >= 10 && parsed <= 5000
      }, 'O raio deve ficar entre 10 e 5.000 metros.'),
    validFrom: z.string().min(1, 'Informe o início da vigência.'),
    validUntil: z.string(),
    status: z.enum(['ACTIVE', 'INACTIVE']),
  })
  .refine((values) => !values.validUntil || values.validUntil >= values.validFrom, {
    path: ['validUntil'],
    message: 'O fim deve ser igual ou posterior ao início.',
  })

type WorkLocationForm = z.infer<typeof schema>

type WorkLocationDialogProps = {
  open: boolean
  location: WorkLocation | null
  clients: Client[]
  defaultClientId: string
  onOpenChange: (open: boolean) => void
}

export function WorkLocationDialog({
  open,
  location,
  clients,
  defaultClientId,
  onOpenChange,
}: WorkLocationDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        {open && (
          <WorkLocationFormContent
            location={location}
            clients={clients}
            defaultClientId={defaultClientId}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function WorkLocationFormContent({
  location,
  clients,
  defaultClientId,
  onDone,
}: {
  location: WorkLocation | null
  clients: Client[]
  defaultClientId: string
  onDone: () => void
}) {
  const save = useSaveWorkLocation()
  const editing = Boolean(location)
  const availableClients = clients.filter(
    (client) => client.status === 'ACTIVE' || client.id === location?.clientId,
  )
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<WorkLocationForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      clientId:
        location?.clientId ??
        (defaultClientId || (availableClients.length === 1 ? (availableClients[0]?.id ?? '') : '')),
      name: location?.name ?? '',
      addressLine: location?.addressLine ?? '',
      city: location?.city ?? '',
      state: location?.state ?? '',
      latitude: location?.latitude?.toString() ?? '',
      longitude: location?.longitude?.toString() ?? '',
      radiusMeters: String(location?.radiusMeters ?? 150),
      validFrom: location?.validFrom ?? todayIso(),
      validUntil: location?.validUntil ?? '',
      status: location?.status ?? 'ACTIVE',
    },
  })

  function splitPastedCoordinates(event: React.ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData('text')
    const match = text.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*$/)
    if (match?.[1] && match[2]) {
      event.preventDefault()
      setValue('latitude', match[1], { shouldValidate: true })
      setValue('longitude', match[2], { shouldValidate: true })
    }
  }

  async function onSubmit(values: WorkLocationForm) {
    try {
      await save.mutateAsync({
        id: location?.id,
        input: {
          clientId: values.clientId,
          name: values.name,
          addressLine: values.addressLine,
          city: values.city,
          state: values.state,
          latitude: parseDecimal(values.latitude),
          longitude: parseDecimal(values.longitude),
          radiusMeters: Number(values.radiusMeters),
          validFrom: values.validFrom,
          validUntil: values.validUntil || undefined,
          status: values.status,
        },
      })
      toast.success(editing ? 'Local de trabalho atualizado.' : 'Local de trabalho cadastrado.')
      onDone()
    } catch (error) {
      const problem = error instanceof ProblemError ? error.problem : {}
      const fieldErrors = Object.entries(problem.errors ?? {})
      if (problem.code === 'invalid_period') {
        setError('validUntil', { message: problem.detail })
      } else if (problem.code === 'unknown_client' || problem.code === 'inactive_client') {
        setError('clientId', { message: problem.detail })
      } else if (fieldErrors.length > 0) {
        for (const [name, message] of fieldErrors) {
          setError(name as FieldPath<WorkLocationForm>, { message })
        }
      } else {
        toast.error(error instanceof Error ? error.message : 'Não foi possível salvar.')
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{editing ? 'Editar local de trabalho' : 'Novo local de trabalho'}</DialogTitle>
        <DialogDescription>
          A cerca geográfica é o círculo com centro nas coordenadas e o raio informado. Cole
          &quot;latitude, longitude&quot; no campo de latitude para preencher os dois.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="location-client" label="Cliente" error={errors.clientId?.message}>
          <NativeSelect
            id="location-client"
            disabled={editing}
            aria-invalid={Boolean(errors.clientId)}
            {...register('clientId')}
          >
            <option value="">Selecione</option>
            {availableClients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="location-name" label="Nome do local" error={errors.name?.message}>
          <Input id="location-name" aria-invalid={Boolean(errors.name)} {...register('name')} />
        </FormField>
        <FormField
          id="location-address"
          label="Endereço"
          error={errors.addressLine?.message}
          className="sm:col-span-2"
        >
          <Input
            id="location-address"
            aria-invalid={Boolean(errors.addressLine)}
            {...register('addressLine')}
          />
        </FormField>
        <FormField id="location-city" label="Cidade" error={errors.city?.message}>
          <Input id="location-city" aria-invalid={Boolean(errors.city)} {...register('city')} />
        </FormField>
        <FormField id="location-state" label="UF" error={errors.state?.message}>
          <NativeSelect
            id="location-state"
            aria-invalid={Boolean(errors.state)}
            {...register('state')}
          >
            <option value="">Selecione</option>
            {STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="location-latitude" label="Latitude" error={errors.latitude?.message}>
          <Input
            id="location-latitude"
            inputMode="decimal"
            placeholder="-12.971400"
            aria-invalid={Boolean(errors.latitude)}
            onPaste={splitPastedCoordinates}
            {...register('latitude')}
          />
        </FormField>
        <FormField id="location-longitude" label="Longitude" error={errors.longitude?.message}>
          <Input
            id="location-longitude"
            inputMode="decimal"
            placeholder="-38.501400"
            aria-invalid={Boolean(errors.longitude)}
            {...register('longitude')}
          />
        </FormField>
        <FormField
          id="location-radius"
          label="Raio da cerca (metros)"
          error={errors.radiusMeters?.message}
          description="Entre 10 e 5.000 metros."
        >
          <Input
            id="location-radius"
            type="number"
            min={10}
            max={5000}
            step={10}
            aria-invalid={Boolean(errors.radiusMeters)}
            {...register('radiusMeters')}
          />
        </FormField>
        {editing ? (
          <FormField id="location-status" label="Situação">
            <NativeSelect id="location-status" {...register('status')}>
              <option value="ACTIVE">Ativo</option>
              <option value="INACTIVE">Inativo</option>
            </NativeSelect>
          </FormField>
        ) : (
          <div aria-hidden className="hidden sm:block" />
        )}
        <FormField id="location-from" label="Início da vigência" error={errors.validFrom?.message}>
          <Input
            id="location-from"
            type="date"
            aria-invalid={Boolean(errors.validFrom)}
            {...register('validFrom')}
          />
        </FormField>
        <FormField
          id="location-until"
          label="Fim da vigência (opcional)"
          error={errors.validUntil?.message}
        >
          <Input
            id="location-until"
            type="date"
            aria-invalid={Boolean(errors.validUntil)}
            {...register('validUntil')}
          />
        </FormField>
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
