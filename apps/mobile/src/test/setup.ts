import { memoryBackend, setStorageBackend } from '@/lib/storage/secure-value'

beforeEach(() => {
  setStorageBackend(memoryBackend())
})
