import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useApi } from '@/lib/api/api-context'
import { unwrap } from '@/lib/api/problem'
import type { components } from '@/lib/api/schema'

export type Employee = components['schemas']['EmployeeResponse']
export type EmployeePage = components['schemas']['PageResponseEmployeeResponse']
export type CreateEmployeeInput = components['schemas']['CreateEmployeeRequest']
export type UpdateEmployeeInput = components['schemas']['UpdateEmployeeRequest']

export type Device = components['schemas']['DeviceResponse']

export type EmployeeFilters = {
  search: string
  establishmentId: string
  status: '' | 'ACTIVE' | 'INACTIVE'
  page: number
}

export const PAGE_SIZE = 20
const EMPLOYEES = ['employees'] as const

export function useEmployees(filters: EmployeeFilters) {
  const api = useApi()
  return useQuery({
    queryKey: [...EMPLOYEES, filters],
    placeholderData: keepPreviousData,
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/employees', {
          params: {
            query: {
              search: filters.search || undefined,
              establishmentId: filters.establishmentId || undefined,
              status: filters.status || undefined,
              page: filters.page,
              size: PAGE_SIZE,
            },
          },
        }),
      ),
  })
}

export function useActiveEmployees() {
  const api = useApi()
  return useQuery({
    queryKey: [...EMPLOYEES, 'options'],
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/employees', {
          params: { query: { status: 'ACTIVE', size: 100 } },
        }),
      ).content ?? [],
  })
}

export function useCreateEmployee() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateEmployeeInput) =>
      unwrap(await api.POST('/api/v1/employees', { body: input })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: EMPLOYEES }),
  })
}

export function useUpdateEmployee() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: UpdateEmployeeInput }) =>
      unwrap(await api.PUT('/api/v1/employees/{id}', { params: { path: { id } }, body: input })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: EMPLOYEES }),
  })
}

export function useResetPassword() {
  const api = useApi()
  return useMutation({
    mutationFn: async ({ id, password }: { id: string; password: string }) => {
      const { error, response } = await api.PUT('/api/v1/employees/{id}/password', {
        params: { path: { id } },
        body: { password },
      })
      if (!response.ok) {
        unwrap({ error })
      }
    },
  })
}

const DEVICES = ['devices'] as const

export function useDevices(employeeId: string | undefined) {
  const api = useApi()
  return useQuery({
    queryKey: [...DEVICES, employeeId],
    enabled: Boolean(employeeId),
    queryFn: async () =>
      unwrap(await api.GET('/api/v1/devices', { params: { query: { employeeId: employeeId! } } })),
  })
}

export function useDeviceAction() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'approve' | 'revoke' }) =>
      unwrap(
        action === 'approve'
          ? await api.POST('/api/v1/devices/{id}/approve', { params: { path: { id } } })
          : await api.POST('/api/v1/devices/{id}/revoke', { params: { path: { id } } }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: DEVICES }),
  })
}
