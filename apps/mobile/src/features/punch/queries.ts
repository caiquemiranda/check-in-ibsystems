import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as Crypto from 'expo-crypto'
import { useApi } from '@/lib/api/api-context'
import type { components } from '@/lib/api/schema'
import { trustedClock } from '@/lib/clock/trusted-clock'
import { loadDeviceIdentity } from '@/lib/device/identity'
import type { CapturedLocation } from './location'
import { signPunch, type SignedFields } from './signature'

export type Punch = components['schemas']['PunchView']

export const MY_PUNCHES_KEY = ['punches', 'mine'] as const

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
  location: () => Promise<CapturedLocation>
}

export class PunchError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message)
  }
}

export function useRegisterPunch() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ deviceId, location }: RegisterPunchInput): Promise<Punch> => {
      const eventId = Crypto.randomUUID()
      const capturedAt = new Date().toISOString()
      const trustedTime = trustedClock.now()?.toISOString()
      const captured = await location()
      const fields: SignedFields = {
        eventId,
        deviceId,
        capturedAt,
        ...(trustedTime ? { trustedTime } : {}),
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
        throw new PunchError(
          'Sem conexão com o servidor. A marcação não foi registrada; tente novamente.',
          'network',
        )
      }
      const { data, error } = result
      if (!data) {
        const problem = error as { detail?: string; code?: string } | undefined
        throw new PunchError(
          problem?.detail ?? 'Não foi possível registrar o ponto. Tente novamente.',
          problem?.code,
        )
      }
      return data
    },
    onSuccess: (punch) => {
      queryClient.setQueryData<Punch[]>(MY_PUNCHES_KEY, (current) => [
        punch,
        ...(current ?? []).filter((item) => item.id !== punch.id),
      ])
    },
  })
}
