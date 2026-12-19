import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useApi } from '@/lib/api/api-context'
import { unwrap } from '@/lib/api/problem'
import type { components } from '@/lib/api/schema'

export type Client = components['schemas']['ClientResponse']
export type WorkLocation = components['schemas']['WorkLocationResponse']
export type Assignment = components['schemas']['AssignmentView']
export type GeofenceResult = components['schemas']['GeofenceResult']
export type ClientInput = components['schemas']['CreateClientRequest'] &
  Partial<Pick<Client, 'status'>>
export type WorkLocationInput = Omit<
  components['schemas']['CreateWorkLocationRequest'],
  'clientId'
> &
  Partial<Pick<WorkLocation, 'status' | 'clientId'>>
export type AssignInput = components['schemas']['AssignRequest']

const CLIENTS = ['clients'] as const
const WORK_LOCATIONS = ['work-locations'] as const
const ASSIGNMENTS = ['assignments'] as const

export function useClients() {
  const api = useApi()
  return useQuery({
    queryKey: CLIENTS,
    queryFn: async () => unwrap(await api.GET('/api/v1/clients')),
  })
}

export function useWorkLocations(clientId: string) {
  const api = useApi()
  return useQuery({
    queryKey: [...WORK_LOCATIONS, clientId],
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/work-locations', {
          params: { query: { clientId: clientId || undefined } },
        }),
      ),
  })
}

export function useAssignments(workLocationId: string | undefined) {
  const api = useApi()
  return useQuery({
    queryKey: [...ASSIGNMENTS, workLocationId],
    enabled: Boolean(workLocationId),
    queryFn: async () =>
      unwrap(
        await api.GET('/api/v1/assignments', {
          params: { query: { workLocationId } },
        }),
      ),
  })
}

export function useSaveClient() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: ClientInput }) =>
      id
        ? unwrap(
            await api.PUT('/api/v1/clients/{id}', {
              params: { path: { id } },
              body: { name: input.name, cnpj: input.cnpj, status: input.status ?? 'ACTIVE' },
            }),
          )
        : unwrap(
            await api.POST('/api/v1/clients', { body: { name: input.name, cnpj: input.cnpj } }),
          ),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: CLIENTS }),
        queryClient.invalidateQueries({ queryKey: ASSIGNMENTS }),
      ]),
  })
}

export function useSaveWorkLocation() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: WorkLocationInput }) => {
      const { clientId, status, ...data } = input
      return id
        ? unwrap(
            await api.PUT('/api/v1/work-locations/{id}', {
              params: { path: { id } },
              body: { ...data, status: status ?? 'ACTIVE' },
            }),
          )
        : unwrap(
            await api.POST('/api/v1/work-locations', {
              body: { ...data, clientId: clientId ?? '' },
            }),
          )
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: WORK_LOCATIONS }),
        queryClient.invalidateQueries({ queryKey: ASSIGNMENTS }),
      ]),
  })
}

export function useAssign() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: AssignInput) =>
      unwrap(await api.POST('/api/v1/assignments', { body: input })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ASSIGNMENTS }),
  })
}

export function useEndAssignment() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, validUntil }: { id: string; validUntil: string }) =>
      unwrap(
        await api.POST('/api/v1/assignments/{id}/end', {
          params: { path: { id } },
          body: { validUntil },
        }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ASSIGNMENTS }),
  })
}

export function useGeofenceCheck() {
  const api = useApi()
  return useMutation({
    mutationFn: async ({
      id,
      latitude,
      longitude,
    }: {
      id: string
      latitude: number
      longitude: number
    }) =>
      unwrap(
        await api.GET('/api/v1/work-locations/{id}/geofence', {
          params: { path: { id }, query: { latitude, longitude } },
        }),
      ),
  })
}
