import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useApi } from '@/lib/api/api-context'
import { unwrap } from '@/lib/api/problem'
import type { components } from '@/lib/api/schema'

export type Punch = components['schemas']['PunchView']
export type RiskLevel = NonNullable<Punch['riskLevel']>
export type RiskReview = components['schemas']['RiskReviewView']
export type ReviewDecision = components['schemas']['ReviewRequest']['decision']
export type ReviewStatus = 'ANY' | 'PENDING' | 'REVIEWED'

export type PunchFilters = {
  from: string
  to: string
  employeeId: string
  workLocationId: string
  flaggedOnly: boolean
  minRisk?: number
  review?: ReviewStatus
  page: number
}

export const PAGE_SIZE = 50

export function usePunches(filters: PunchFilters, enabled = true) {
  const api = useApi()
  return useQuery({
    queryKey: ['punches', filters],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/punches', {
          params: {
            query: {
              from: filters.from,
              to: filters.to,
              employeeId: filters.employeeId || undefined,
              workLocationId: filters.workLocationId || undefined,
              flaggedOnly: filters.flaggedOnly || undefined,
              minRisk: filters.minRisk,
              review: filters.review,
              page: filters.page,
              size: PAGE_SIZE,
            },
          },
        }),
      ),
  })
}

const REVIEWS = 'punch-reviews'

export function usePunchReviews(punchId: string | undefined) {
  const api = useApi()
  return useQuery({
    queryKey: [REVIEWS, punchId],
    enabled: Boolean(punchId),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/punches/{punchId}/reviews', {
          params: { path: { punchId: punchId! } },
        }),
      ),
  })
}

export function useReviewPunch() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      punchId,
      decision,
      note,
    }: {
      punchId: string
      decision: ReviewDecision
      note: string
    }) =>
      unwrap(
        await api.POST('/api/v1/punches/{punchId}/reviews', {
          params: { path: { punchId } },
          body: { decision, note },
        }),
      ),
    onSuccess: async (_, { punchId }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['punches'] }),
        queryClient.invalidateQueries({ queryKey: [REVIEWS, punchId] }),
      ])
    },
  })
}
