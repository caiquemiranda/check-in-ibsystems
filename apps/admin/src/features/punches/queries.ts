import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useApi } from '@/lib/api/api-context'
import { unwrap } from '@/lib/api/problem'
import type { components } from '@/lib/api/schema'

export type Punch = components['schemas']['PunchView']

export type PunchFilters = {
  from: string
  to: string
  employeeId: string
  workLocationId: string
  flaggedOnly: boolean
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
              page: filters.page,
              size: PAGE_SIZE,
            },
          },
        }),
      ),
  })
}
