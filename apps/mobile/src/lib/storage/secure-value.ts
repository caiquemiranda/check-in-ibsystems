import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

export type StorageBackend = {
  getItem(key: string): Promise<string | null>
  setItem(key: string, value: string): Promise<void>
  deleteItem(key: string): Promise<void>
}

export type SecureValue = {
  read(): Promise<string | null>
  write(value: string): Promise<void>
  remove(): Promise<void>
}

const secureOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
}

const secureStoreBackend: StorageBackend = {
  getItem: (key) => SecureStore.getItemAsync(key, secureOptions),
  setItem: (key, value) => SecureStore.setItemAsync(key, value, secureOptions),
  deleteItem: (key) => SecureStore.deleteItemAsync(key, secureOptions),
}

export function memoryBackend(): StorageBackend {
  const values = new Map<string, string>()
  return {
    getItem: async (key) => values.get(key) ?? null,
    setItem: async (key, value) => {
      values.set(key, value)
    },
    deleteItem: async (key) => {
      values.delete(key)
    },
  }
}

let backend: StorageBackend = Platform.OS === 'web' ? memoryBackend() : secureStoreBackend

export function setStorageBackend(next: StorageBackend) {
  backend = next
}

export function secureValue(key: string): SecureValue {
  return {
    read: () => backend.getItem(key).catch(() => null),
    write: (value) => backend.setItem(key, value),
    remove: () => backend.deleteItem(key).catch(() => undefined),
  }
}

export async function readJson<T>(value: SecureValue): Promise<T | null> {
  const raw = await value.read()
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}
