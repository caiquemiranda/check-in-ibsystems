import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2Icon } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { problemMessage } from '@/lib/api/problem'
import { formatInstant, formatLocalDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { punchFlagLabels } from './punch-flags'
import { type Punch, usePunchReviews, useReviewPunch } from './queries'
import { RiskBadge } from './risk'
import { REVIEWABLE_SCORE, reviewDecisionLabels } from './risk-labels'

const schema = z.object({
  decision: z.enum(['LEGITIMATE', 'IRREGULAR'], { message: 'Escolha uma decisão.' }),
  note: z
    .string()
    .trim()
    .min(10, 'Descreva a análise em pelo menos 10 caracteres.')
    .max(1000, 'Use no máximo 1000 caracteres.'),
})

type ReviewForm = z.infer<typeof schema>

const decisions = [
  {
    value: 'LEGITIMATE',
    title: 'Legítima',
    description: 'A ocorrência tem explicação e a marcação é regular.',
  },
  {
    value: 'IRREGULAR',
    title: 'Irregular',
    description: 'A ocorrência indica irregularidade e será tratada com o RH.',
  },
] as const

type ReviewDialogProps = {
  punch: Punch | null
  onOpenChange: (open: boolean) => void
}

export function ReviewDialog({ punch, onOpenChange }: ReviewDialogProps) {
  return (
    <Dialog open={Boolean(punch)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        {punch && <ReviewContent punch={punch} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function ReviewContent({ punch, onDone }: { punch: Punch; onDone: () => void }) {
  const history = usePunchReviews(punch.id)
  const flags = punch.flags ?? []
  const reviewable = (punch.riskScore ?? 0) >= REVIEWABLE_SCORE

  return (
    <>
      <DialogHeader>
        <DialogTitle>Análise da marcação NSR {punch.nsr}</DialogTitle>
        <DialogDescription>
          {punch.employeeName} · matrícula {punch.employeeRegistration} ·{' '}
          {formatLocalDateTime(punch.localDateTime)}
        </DialogDescription>
      </DialogHeader>

      <section className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">Ocorrências</h3>
          <RiskBadge punch={punch} />
        </div>
        {flags.length > 0 ? (
          <ul className="space-y-1 text-sm">
            {flags.map((flag) => (
              <li key={flag}>
                <span className="font-medium">{punchFlagLabels[flag].short}:</span>{' '}
                <span className="text-muted-foreground">{punchFlagLabels[flag].description}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhum alerta registrado.</p>
        )}
        {punch.workLocationName && (
          <p className="text-sm text-muted-foreground">
            Local: {punch.workLocationName}
            {punch.clientName && ` · ${punch.clientName}`}
          </p>
        )}
      </section>

      <Separator />

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Histórico de análises</h3>
        {history.isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}
        {history.isError && (
          <p role="alert" className="text-sm text-destructive">
            Não foi possível carregar o histórico.
          </p>
        )}
        {history.data?.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma análise registrada.</p>
        )}
        {history.data && history.data.length > 0 && (
          <ol className="space-y-2">
            {history.data.map((review) => (
              <li key={review.id} className="rounded-md border p-3 text-sm">
                <p className="font-medium">
                  {review.decision ? reviewDecisionLabels[review.decision] : '—'}
                  <span className="font-normal text-muted-foreground">
                    {' '}
                    · {review.reviewerName} · {formatInstant(review.reviewedAt)}
                  </span>
                </p>
                <p className="mt-1 whitespace-pre-line">{review.note}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {reviewable ? (
        <>
          <Separator />
          <ReviewFormSection punch={punch} onDone={onDone} />
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Marcações com pontuação abaixo de {REVIEWABLE_SCORE} não precisam de análise.
        </p>
      )}
    </>
  )
}

function ReviewFormSection({ punch, onDone }: { punch: Punch; onDone: () => void }) {
  const review = useReviewPunch()
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<ReviewForm>({
    resolver: zodResolver(schema),
    defaultValues: { note: '' },
  })
  const selected = useWatch({ control, name: 'decision' })

  async function onSubmit(values: ReviewForm) {
    try {
      await review.mutateAsync({ punchId: punch.id!, ...values })
      toast.success('Análise registrada.')
      onDone()
    } catch (error) {
      setError('root', {
        message: error instanceof Error ? error.message : problemMessage(error),
      })
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">
          {punch.review ? 'Nova análise' : 'Decisão'}
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {decisions.map((decision) => (
            <label
              key={decision.value}
              className={cn(
                'flex cursor-pointer gap-3 rounded-md border p-3 text-sm transition-colors',
                selected === decision.value && 'border-primary bg-primary/5',
              )}
            >
              <input
                type="radio"
                value={decision.value}
                className="mt-0.5 size-4 accent-primary"
                {...register('decision')}
              />
              <span>
                <span className="block font-medium">{decision.title}</span>
                <span className="text-muted-foreground">{decision.description}</span>
              </span>
            </label>
          ))}
        </div>
        {errors.decision && (
          <p role="alert" className="text-sm text-destructive">
            {errors.decision.message}
          </p>
        )}
      </fieldset>

      <div className="space-y-2">
        <label htmlFor="review-note" className="text-sm font-semibold">
          Justificativa
        </label>
        <textarea
          id="review-note"
          rows={4}
          aria-invalid={Boolean(errors.note)}
          placeholder="Ex.: funcionário confirmou com o supervisor que estava na casa de máquinas, sem sinal."
          className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive"
          {...register('note')}
        />
        {errors.note && (
          <p role="alert" className="text-sm text-destructive">
            {errors.note.message}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          A análise não altera a marcação nem a pontuação e fica registrada no histórico.
        </p>
      </div>

      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root.message}
        </p>
      )}

      <DialogFooter>
        <Button type="submit" disabled={review.isPending}>
          {review.isPending && <Loader2Icon className="animate-spin" />}
          Registrar análise
        </Button>
      </DialogFooter>
    </form>
  )
}
