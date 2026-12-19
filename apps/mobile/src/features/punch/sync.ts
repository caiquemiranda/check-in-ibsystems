import type { ApiClient } from '@/lib/api/client'
import type { PunchQueue } from './offline-queue'
import type { Punch } from './keys'
import { signPunch } from './signature'

const RETRYABLE = new Set([401, 408, 425, 429])
const REJECTED = 'A marcação foi recusada pelo servidor.'

export type SyncResult = { sent: Punch[]; rejected: number; interrupted: boolean }

type LocationStatus = 'GRANTED' | 'DENIED' | 'UNAVAILABLE'

export async function syncQueue(
  api: ApiClient,
  queue: PunchQueue,
  userId: string,
  secretKey: Uint8Array,
): Promise<SyncResult> {
  await queue.load()
  const result: SyncResult = { sent: [], rejected: 0, interrupted: false }
  const pending = queue
    .items()
    .filter((item) => item.status === 'PENDING' && item.userId === userId)

  for (const item of pending) {
    const fields = { ...item.fields, offline: true }
    const body = {
      ...fields,
      locationStatus: fields.locationStatus as LocationStatus,
      signature: signPunch(fields, secretKey),
    }
    let response
    try {
      response = await api.POST('/api/v1/punches', { body })
    } catch {
      await queue.recordFailure(fields.eventId)
      return { ...result, interrupted: true }
    }
    if (response.data) {
      await queue.remove(fields.eventId)
      result.sent.push(response.data)
      continue
    }
    const status = response.response.status
    if (status >= 500 || RETRYABLE.has(status)) {
      await queue.recordFailure(fields.eventId)
      return { ...result, interrupted: true }
    }
    const problem = response.error as { detail?: string } | undefined
    await queue.reject(fields.eventId, problem?.detail ?? REJECTED)
    result.rejected += 1
  }
  return result
}
