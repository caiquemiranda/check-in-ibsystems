import { useQueryClient } from '@tanstack/react-query'
import { useNetworkState } from 'expo-network'
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { AppState } from 'react-native'
import { useAuth } from '@/features/auth/auth-context'
import { useApi } from '@/lib/api/api-context'
import { loadDeviceIdentity } from '@/lib/device/identity'
import { createPunchQueue, type PunchQueue, type QueuedPunch } from './offline-queue'
import { MY_PUNCHES_KEY, type Punch } from './keys'
import { syncQueue } from './sync'

export const RETRY_DELAYS_MS = [15_000, 30_000, 60_000, 120_000, 300_000]

type PunchSyncValue = {
  queue: PunchQueue
  pending: QueuedPunch[]
  rejected: QueuedPunch[]
  syncing: boolean
  syncNow: () => Promise<void>
}

const PunchSyncContext = createContext<PunchSyncValue | null>(null)

export function PunchSyncProvider({
  children,
  queue: providedQueue,
}: {
  children: ReactNode
  queue?: PunchQueue
}) {
  const api = useApi()
  const { user, offline } = useAuth()
  const queryClient = useQueryClient()
  const network = useNetworkState()
  const [queue] = useState(() => providedQueue ?? createPunchQueue())
  const items = useSyncExternalStore(queue.subscribe, queue.items, queue.items)
  const [syncing, setSyncing] = useState(false)
  const running = useRef(false)
  const failures = useRef(0)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const retry = useRef<() => void>(() => undefined)
  const userId = user?.id

  const syncNow = useCallback(async () => {
    if (!userId || running.current) return
    running.current = true
    setSyncing(true)
    if (timer.current) clearTimeout(timer.current)
    try {
      await queue.load()
      if (!queue.items().some((item) => item.status === 'PENDING' && item.userId === userId)) {
        failures.current = 0
        return
      }
      const identity = await loadDeviceIdentity()
      const result = await syncQueue(api, queue, userId, identity.secretKey)
      if (result.sent.length > 0) {
        queryClient.setQueryData<Punch[]>(MY_PUNCHES_KEY, (current) => {
          const sentIds = new Set(result.sent.map((punch) => punch.id))
          return [...result.sent, ...(current ?? []).filter((punch) => !sentIds.has(punch.id))]
        })
        void queryClient.invalidateQueries({ queryKey: MY_PUNCHES_KEY })
      }
      const stillPending = queue
        .items()
        .some((item) => item.status === 'PENDING' && item.userId === userId)
      if (result.interrupted && stillPending) {
        const delay = RETRY_DELAYS_MS[Math.min(failures.current, RETRY_DELAYS_MS.length - 1)]
        failures.current += 1
        timer.current = setTimeout(() => retry.current(), delay)
      } else {
        failures.current = 0
      }
    } catch {
      failures.current += 1
    } finally {
      running.current = false
      setSyncing(false)
    }
  }, [api, queue, queryClient, userId])

  useEffect(() => {
    retry.current = () => void syncNow()
  }, [syncNow])

  const connected = Boolean(network.isInternetReachable ?? network.isConnected)

  useEffect(() => {
    void queue.load()
  }, [queue])

  useEffect(() => {
    if (!connected || offline) return
    failures.current = 0
    void queue.load().then(() => syncNow())
  }, [connected, offline, queue, syncNow])

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncNow()
    })
    return () => {
      subscription.remove()
      if (timer.current) clearTimeout(timer.current)
    }
  }, [syncNow])

  const value = useMemo<PunchSyncValue>(() => {
    const mine = items.filter((item) => item.userId === userId)
    return {
      queue,
      pending: mine.filter((item) => item.status === 'PENDING'),
      rejected: mine.filter((item) => item.status === 'REJECTED'),
      syncing,
      syncNow,
    }
  }, [items, userId, queue, syncing, syncNow])

  return <PunchSyncContext.Provider value={value}>{children}</PunchSyncContext.Provider>
}

export function usePunchSync(): PunchSyncValue {
  const context = useContext(PunchSyncContext)
  if (!context) {
    throw new Error('usePunchSync must be used within PunchSyncProvider')
  }
  return context
}
