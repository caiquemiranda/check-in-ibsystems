import { useQuery } from '@tanstack/react-query'
import Constants from 'expo-constants'
import * as Device from 'expo-device'
import { Platform } from 'react-native'
import { useApi } from '@/lib/api/api-context'
import type { components } from '@/lib/api/schema'
import { loadDeviceIdentity } from '@/lib/device/identity'

export type RegisteredDevice = components['schemas']['DeviceResponse']

export const DEVICE_KEY = ['device'] as const

function platform(): 'ANDROID' | 'IOS' | 'WEB' {
  if (Platform.OS === 'android') return 'ANDROID'
  if (Platform.OS === 'ios') return 'IOS'
  return 'WEB'
}

export function useDevice() {
  const api = useApi()
  return useQuery({
    queryKey: DEVICE_KEY,
    staleTime: Infinity,
    queryFn: async (): Promise<RegisteredDevice> => {
      const identity = await loadDeviceIdentity()
      const { data, error } = await api.POST('/api/v1/devices', {
        body: {
          installationId: identity.installationId,
          publicKey: identity.publicKey,
          platform: platform(),
          model: Device.modelName ?? undefined,
          appVersion: Constants.expoConfig?.version,
        },
      })
      if (!data) {
        throw error ?? new Error('Device registration failed')
      }
      return data
    },
  })
}
