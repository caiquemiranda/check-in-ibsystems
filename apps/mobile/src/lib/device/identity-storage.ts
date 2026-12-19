import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

export type IdentityStorage = {
  read(): Promise<string | null>
  write(value: string): Promise<void>
}

const KEY = 'checkin.deviceIdentity'

const secureOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
}

const secureIdentityStorage: IdentityStorage = {
  read: () => SecureStore.getItemAsync(KEY, secureOptions),
  write: (value) => SecureStore.setItemAsync(KEY, value, secureOptions),
}

const browserIdentityStorage: IdentityStorage = {
  read: async () => globalThis.localStorage?.getItem(KEY) ?? null,
  write: async (value) => globalThis.localStorage?.setItem(KEY, value),
}

export function memoryIdentityStorage(initial: string | null = null): IdentityStorage {
  let value = initial
  return {
    read: async () => value,
    write: async (next) => {
      value = next
    },
  }
}

export const defaultIdentityStorage: IdentityStorage =
  Platform.OS === 'web' ? browserIdentityStorage : secureIdentityStorage
