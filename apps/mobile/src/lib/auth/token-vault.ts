import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

export type TokenVault = {
  read(): Promise<string | null>
  write(value: string): Promise<void>
  remove(): Promise<void>
}

const KEY = 'checkin.refreshToken'

const secureOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
}

export const secureTokenVault: TokenVault = {
  read: () => SecureStore.getItemAsync(KEY, secureOptions),
  write: (value) => SecureStore.setItemAsync(KEY, value, secureOptions),
  remove: () => SecureStore.deleteItemAsync(KEY, secureOptions),
}

export function memoryTokenVault(initial: string | null = null): TokenVault {
  let value = initial
  return {
    read: async () => value,
    write: async (next) => {
      value = next
    },
    remove: async () => {
      value = null
    },
  }
}

export const defaultTokenVault: TokenVault =
  Platform.OS === 'web' ? memoryTokenVault() : secureTokenVault
