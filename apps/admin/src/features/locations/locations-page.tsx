import { CrosshairIcon, ExternalLinkIcon, PencilIcon, PlusIcon, UsersIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '@/components/page-header'
import { StatusBadge } from '@/components/status-badge'
import { TableState } from '@/components/table-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { NativeSelect } from '@/components/ui/native-select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { isAdmin, useAuth } from '@/features/auth/auth-context'
import { formatCnpj, formatCoordinates, formatPeriod } from '@/lib/format'
import { AssignmentsDialog } from './assignments-dialog'
import { ClientDialog } from './client-dialog'
import { GeofenceDialog } from './geofence-dialog'
import { type Client, type WorkLocation, useClients, useWorkLocations } from './queries'
import { WorkLocationDialog } from './work-location-dialog'

type Editing<T> = { open: boolean; item: T | null }

function mapUrl(location: WorkLocation) {
  const { latitude, longitude } = location
  return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`
}

export function LocationsPage() {
  const { user } = useAuth()
  const canEdit = isAdmin(user)
  const clients = useClients()
  const [clientId, setClientId] = useState('')
  const locations = useWorkLocations(clientId)
  const [clientDialog, setClientDialog] = useState<Editing<Client>>({ open: false, item: null })
  const [locationDialog, setLocationDialog] = useState<Editing<WorkLocation>>({
    open: false,
    item: null,
  })
  const [assignmentsOf, setAssignmentsOf] = useState<WorkLocation | null>(null)
  const [geofenceOf, setGeofenceOf] = useState<WorkLocation | null>(null)

  const clientNames = useMemo(
    () => new Map((clients.data ?? []).map((client) => [client.id, client.name])),
    [clients.data],
  )
  const hasActiveClient = clients.data?.some((client) => client.status === 'ACTIVE') ?? false

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clientes e locais de trabalho"
        description="Onde os funcionários trabalham e a cerca geográfica aceita em cada local."
      />

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>
              <h2>Clientes</h2>
            </CardTitle>
            <CardDescription>Contratantes dos serviços em locais externos.</CardDescription>
          </div>
          {canEdit && (
            <Button onClick={() => setClientDialog({ open: true, item: null })}>
              <PlusIcon />
              Novo cliente
            </Button>
          )}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>CNPJ</TableHead>
                <TableHead>Situação</TableHead>
                {canEdit && <TableHead className="w-12" aria-label="Ações" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableState
                columns={canEdit ? 4 : 3}
                isLoading={clients.isLoading}
                isError={clients.isError}
                isEmpty={clients.data?.length === 0}
                emptyMessage="Nenhum cliente cadastrado."
              />
              {clients.data?.map((client) => (
                <TableRow key={client.id}>
                  <TableCell className="font-medium">{client.name}</TableCell>
                  <TableCell className="tabular-nums">
                    {client.cnpj ? formatCnpj(client.cnpj) : '—'}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={client.status} />
                  </TableCell>
                  {canEdit && (
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Editar ${client.name}`}
                        onClick={() => setClientDialog({ open: true, item: client })}
                      >
                        <PencilIcon />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>
              <h2>Locais de trabalho</h2>
            </CardTitle>
            <CardDescription>Coordenadas, raio da cerca e vigência de cada local.</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <NativeSelect
              aria-label="Filtrar por cliente"
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
              containerClassName="w-56"
            >
              <option value="">Todos os clientes</option>
              {clients.data?.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </NativeSelect>
            {canEdit && (
              <Button
                disabled={!hasActiveClient}
                onClick={() => setLocationDialog({ open: true, item: null })}
              >
                <PlusIcon />
                Novo local
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Local</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Coordenadas</TableHead>
                <TableHead>Raio</TableHead>
                <TableHead>Vigência</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="w-32" aria-label="Ações" />
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableState
                columns={7}
                isLoading={locations.isLoading}
                isError={locations.isError}
                isEmpty={locations.data?.length === 0}
                emptyMessage="Nenhum local de trabalho cadastrado."
              />
              {locations.data?.map((location) => (
                <TableRow key={location.id}>
                  <TableCell>
                    <span className="font-medium">{location.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {location.city}/{location.state}
                    </span>
                  </TableCell>
                  <TableCell>{clientNames.get(location.clientId) ?? '—'}</TableCell>
                  <TableCell>
                    <a
                      href={mapUrl(location)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 tabular-nums underline-offset-4 hover:underline"
                    >
                      {formatCoordinates(location.latitude, location.longitude)}
                      <ExternalLinkIcon className="size-3" aria-hidden />
                      <span className="sr-only">(abre o mapa em nova aba)</span>
                    </a>
                  </TableCell>
                  <TableCell className="tabular-nums">{location.radiusMeters} m</TableCell>
                  <TableCell className="tabular-nums">
                    {formatPeriod(location.validFrom, location.validUntil)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={location.status} />
                  </TableCell>
                  <TableCell className="space-x-1 text-right whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Vínculos de ${location.name}`}
                      onClick={() => setAssignmentsOf(location)}
                    >
                      <UsersIcon />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Testar cerca de ${location.name}`}
                      onClick={() => setGeofenceOf(location)}
                    >
                      <CrosshairIcon />
                    </Button>
                    {canEdit && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Editar ${location.name}`}
                        onClick={() => setLocationDialog({ open: true, item: location })}
                      >
                        <PencilIcon />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ClientDialog
        open={clientDialog.open}
        client={clientDialog.item}
        onOpenChange={(open) => setClientDialog((current) => ({ ...current, open }))}
      />
      <WorkLocationDialog
        open={locationDialog.open}
        location={locationDialog.item}
        clients={clients.data ?? []}
        defaultClientId={clientId}
        onOpenChange={(open) => setLocationDialog((current) => ({ ...current, open }))}
      />
      <AssignmentsDialog
        location={assignmentsOf}
        canEdit={canEdit}
        onOpenChange={() => setAssignmentsOf(null)}
      />
      <GeofenceDialog location={geofenceOf} onOpenChange={() => setGeofenceOf(null)} />
    </div>
  )
}
