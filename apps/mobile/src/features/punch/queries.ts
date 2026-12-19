import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as Crypto from 'expo-crypto'
import { useApi } from '@/lib/api/api-context'
import { trustedClock } from '@/lib/clock/trusted-clock'
import { loadDeviceIdentity } from '@/lib/device/identity'
import { useAuth } from '@/features/auth/auth-context'
import { localDateTime } from '@/lib/format'
import { MY_PUNCHES_KEY, type Punch } from './keys'
import { confirmIdentity } from './identity-check'
import type { CapturedLocation } from './location'
import type { QueuedPunch } from './offline-queue'
import { usePunchSync } from './punch-sync'
import { signPunch, type SignedFields } from './signature'

export { MY_PUNCHES_KEY, type Punch } from './keys'

export function useMyPunches() {
  const api = useApi()
  return useQuery({
    queryKey: MY_PUNCHES_KEY,
    queryFn: async (): Promise<Punch[]> => {
      const { data, error } = await api.GET('/api/v1/punches/mine')
      if (!data) {
        throw error ?? new Error('Unable to load punches')
      }
      return data
    },
  })
}

type RegisterPunchInput = {
  deviceId: string
  online: boolean
  location: () => Promise<CapturedLocation>
}

export type RegisterOutcome =
  { kind: 'recorded'; punch: Punch } | { kind: 'queued'; item: QueuedPunch }

export class PunchError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message)
  }
}

const NOT_SAVED =
  'Sem conexão com o servidor e não foi possível salvar a marcação no aparelho. Tente novamente.'

export function useRegisterPunch() {
  const api = useApi()
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { queue } = usePunchSync()
  return useMutation({
    mutationFn: async ({
      deviceId,
      online,
      location,
    }: RegisterPunchInput): Promise<RegisterOutcome> => {
      await confirmIdentity()
      const eventId = Crypto.randomUUID()
      const capturedAt = new Date()
      const trusted = trustedClock.now()
      const captured = await location()
      const fields: SignedFields = {
        eventId,
        deviceId,
        capturedAt: capturedAt.toISOString(),
        ...(trusted ? { trustedTime: trusted.toISOString() } : {}),
        offline: false,
        locationStatus: captured.status,
        mockLocation: captured.mocked,
        ...(captured.status === 'GRANTED'
          ? {
              latitude: captured.latitude,
              longitude: captured.longitude,
              accuracyMeters: captured.accuracyMeters,
            }
          : {}),
      }
      const queued = await queue
        .add(fields, user?.id ?? '', localDateTime(trusted ?? capturedAt))
        .catch(() => null)
      const keep = (): RegisterOutcome => {
        if (!queued) throw new PunchError(NOT_SAVED, 'network')
        return { kind: 'queued', item: queued }
      }
      if (!online) return keep()

      const identity = await loadDeviceIdentity()
      const body = {
        ...fields,
        locationStatus: captured.status,
        signature: signPunch(fields, identity.secretKey),
      }
      let result
      try {
        result = await api.POST('/api/v1/punches', { body })
      } catch {
        return keep()
      }
      const { data, error, response } = result
      if (data) {
        if (queued) await queue.remove(eventId)
        return { kind: 'recorded', punch: data }
      }
      if (response.status >= 500) return keep()
      if (queued) await queue.remove(eventId)
      const problem = error as { detail?: string; code?: string } | undefined
      throw new PunchError(
        problem?.detail ?? 'Não foi possível registrar o ponto. Tente novamente.',
        problem?.code,
      )
    },
    onSuccess: (outcome) => {
      if (outcome.kind !== 'recorded') return
      queryClient.setQueryData<Punch[]>(MY_PUNCHES_KEY, (current) => [
        outcome.punch,
        ...(current ?? []).filter((item) => item.id !== outcome.punch.id),
      ])
    },
  })
}
