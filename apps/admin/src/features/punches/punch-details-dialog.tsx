import { ExternalLinkIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import {
  formatCoordinates,
  formatDistance,
  formatInstant,
  formatLocalDateTime,
  mapUrl,
} from '@/lib/format'
import { PunchLocation } from './punch-location'
import { RiskBadge } from './risk'
import { REVIEWABLE_SCORE, reviewDecisionLabels } from './risk-labels'
import { punchFlagLabels } from './punch-flags'
import type { Punch } from './queries'

const locationStatusLabels = {
  GRANTED: 'Capturada',
  DENIED: 'Permissão negada',
  UNAVAILABLE: 'Indisponível',
} as const

type PunchDetailsDialogProps = {
  punch: Punch | null
  onOpenChange: (open: boolean) => void
}

export function PunchDetailsDialog({ punch, onOpenChange }: PunchDetailsDialogProps) {
  return (
    <Dialog open={Boolean(punch)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {punch && <PunchDetails punch={punch} />}
      </DialogContent>
    </Dialog>
  )
}

function Item({ label, children, mono }: { label: string; children: ReactNode; mono?: boolean }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={mono ? 'font-mono text-xs break-all' : 'text-sm'}>{children}</dd>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      <dl className="grid gap-3 sm:grid-cols-2">{children}</dl>
    </section>
  )
}

function PunchDetails({ punch }: { punch: Punch }) {
  const flags = punch.flags ?? []
  const { latitude, longitude } = punch
  const mapLink = latitude != null && longitude != null ? mapUrl(latitude, longitude) : undefined

  return (
    <>
      <DialogHeader>
        <DialogTitle>Marcação NSR {punch.nsr}</DialogTitle>
        <DialogDescription>
          {punch.employeeName} · matrícula {punch.employeeRegistration} ·{' '}
          {formatLocalDateTime(punch.localDateTime)} ({punch.timeZone})
        </DialogDescription>
      </DialogHeader>

      {flags.length > 0 && (
        <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3">
          <p className="text-sm font-medium text-amber-900">
            Marcação registrada com alertas para análise
          </p>
          <ul className="space-y-1 text-sm text-amber-900">
            {flags.map((flag) => (
              <li key={flag}>
                <span className="font-medium">{punchFlagLabels[flag].short}:</span>{' '}
                {punchFlagLabels[flag].description}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Section title="Risco">
        <Item label="Pontuação">
          <RiskBadge punch={punch} />
        </Item>
        <Item label="Análise">
          {punch.review?.decision ? (
            <>
              {reviewDecisionLabels[punch.review.decision]}
              <span className="text-muted-foreground">
                {' '}
                · {punch.review.reviewerName} · {formatInstant(punch.review.reviewedAt)}
              </span>
            </>
          ) : (punch.riskScore ?? 0) >= REVIEWABLE_SCORE ? (
            'Pendente'
          ) : (
            'Não necessária'
          )}
        </Item>
      </Section>

      <Separator />

      <Section title="Horários">
        <Item label="Horário oficial (servidor)">{formatInstant(punch.punchedAt)}</Item>
        <Item label="Horário local do estabelecimento">
          {formatLocalDateTime(punch.localDateTime)}
        </Item>
        <Item label="Horário informado pelo aparelho">{formatInstant(punch.capturedAt)}</Item>
        <Item label="Recebida pelo servidor">{formatInstant(punch.receivedAt)}</Item>
        <Item label="Referência de horário do aparelho">
          {punch.trustedTime ? formatInstant(punch.trustedTime) : 'Sem referência'}
        </Item>
        <Item label="Envio">{punch.offline ? 'Offline, enviada depois' : 'Online'}</Item>
      </Section>

      <Separator />

      <Section title="Localização">
        <Item label="Local de trabalho">
          {punch.workLocationName ? (
            <>
              {punch.workLocationName}
              {punch.clientName && (
                <span className="text-muted-foreground"> · {punch.clientName}</span>
              )}
            </>
          ) : (
            'Sem local vinculado'
          )}
        </Item>
        <Item label="Situação">
          <PunchLocation punch={punch} />
          {punch.radiusMeters != null && (
            <span className="text-muted-foreground"> (raio {punch.radiusMeters} m)</span>
          )}
        </Item>
        <Item label="Coordenadas">
          {mapLink ? (
            <a
              href={mapLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
            >
              {formatCoordinates(punch.latitude, punch.longitude)}
              <ExternalLinkIcon className="size-3.5" aria-hidden />
              <span className="sr-only">(abre o mapa em nova aba)</span>
            </a>
          ) : (
            '—'
          )}
        </Item>
        <Item label="Precisão / captura">
          {formatDistance(punch.accuracyMeters)} ·{' '}
          {locationStatusLabels[punch.locationStatus ?? 'UNAVAILABLE']}
        </Item>
      </Section>

      <Separator />

      <Section title="Integridade">
        <Item label="Aparelho" mono>
          {punch.deviceId}
        </Item>
        <Item label="Identificador do evento" mono>
          {punch.eventId}
        </Item>
        <Item label="Assinatura do aparelho">
          {punch.signatureValid === true
            ? 'Válida'
            : punch.signatureValid === false
              ? 'Inválida'
              : 'Não assinada'}
        </Item>
        <Item label="Hash SHA-256" mono>
          {punch.hash}
        </Item>
        <Item label="Hash anterior" mono>
          {punch.previousHash}
        </Item>
      </Section>

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="secondary">Imutável</Badge>
        Correções são feitas por ajuste, sem alterar a marcação original.
      </p>
    </>
  )
}
