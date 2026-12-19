jest.mock('expo-network', () => ({
  useNetworkState: () => ({ isConnected: true, isInternetReachable: true }),
}))

import { memoryDataFiles, setDataFileFactory } from '@/lib/storage/data-file'
import { memoryBackend, setStorageBackend } from '@/lib/storage/secure-value'

beforeEach(() => {
  setStorageBackend(memoryBackend())
  setDataFileFactory(memoryDataFiles())
})
