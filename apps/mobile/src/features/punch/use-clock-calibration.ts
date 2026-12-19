import { useEffect } from 'react'
import { AppState } from 'react-native'
import { useApi } from '@/lib/api/api-context'
import { trustedClock } from '@/lib/clock/trusted-clock'

export function useClockCalibration() {
  const api = useApi()

  useEffect(() => {
    let cancelled = false

    async function calibrate() {
      const sentAt = performance.now()
      try {
        const { data } = await api.GET('/api/v1/time')
        if (data?.serverTime && !cancelled) {
          trustedClock.calibrate(data.serverTime, sentAt, performance.now())
        }
      } catch {
        return
      }
    }

    void calibrate()
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void calibrate()
    })
    return () => {
      cancelled = true
      subscription.remove()
    }
  }, [api])
}
