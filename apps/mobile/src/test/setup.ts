jest.mock('expo-local-authentication', () => ({
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
  getEnrolledLevelAsync: jest.fn(async () => 0),
  authenticateAsync: jest.fn(async () => ({ success: true })),
}))

jest.mock('expo-network', () => ({
  useNetworkState: () => ({ isConnected: true, isInternetReachable: true }),
}))

import { memoryDataFiles, setDataFileFactory } from '@/lib/storage/data-file'
import { memoryBackend, setStorageBackend } from '@/lib/storage/secure-value'

beforeEach(() => {
  setStorageBackend(memoryBackend())
  setDataFileFactory(memoryDataFiles())
})
