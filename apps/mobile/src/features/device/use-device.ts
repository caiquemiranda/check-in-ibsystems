import { useQuery } from '@tanstack/react-query'
import Constants from 'expo-constants'
import * as Device from 'expo-device'
import { Platform } from 'react-native'
import { useApi } from '@/lib/api/api-context'
import type { components } from '@/lib/api/schema'
import { useAuth } from '@/features/auth/auth-context'
import { loadDeviceIdentity } from '@/lib/device/identity'
import { readJson, secureValue } from '@/lib/storage/secure-value'

export type RegisteredDevice = components['schemas']['DeviceResponse']

export const DEVICE_KEY = ['device'] as const

function platform(): 'ANDROID' | 'IOS' | 'WEB' {
  if (Platform.OS === 'android') return 'ANDROID'
  if (Platform.OS === 'ios') return 'IOS'
  return 'WEB'
}

export function deviceCache(userId: string) {
  return secureValue(`checkin.device.${userId}`)
}

export function useDevice() {
  const api = useApi()
  const { user } = useAuth()
  const userId = user?.id ?? 'anonymous'
  return useQuery({
    queryKey: [...DEVICE_KEY, userId],
    staleTime: Infinity,
    queryFn: async (): Promise<RegisteredDevice> => {
      const cache = deviceCache(userId)
      const identity = await loadDeviceIdentity()
      let result
      try {
        result = await api.POST('/api/v1/devices', {
          body: {
            installationId: identity.installationId,
            publicKey: identity.publicKey,
            platform: platform(),
            model: Device.modelName ?? undefined,
            appVersion: Constants.expoConfig?.version,
          },
        })
      } catch (error) {
        const cached = await readJson<RegisteredDevice>(cache)
        if (cached) return cached
        throw error
      }
      if (!result.data) {
        throw result.error ?? new Error('Device registration failed')
      }
      await cache.write(JSON.stringify(result.data))
      return result.data
    },
  })
}
