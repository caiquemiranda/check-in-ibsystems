import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useApi } from '@/lib/api/api-context'
import { unwrap } from '@/lib/api/problem'
import type { components } from '@/lib/api/schema'

export type Company = components['schemas']['CompanyResponse']
export type Establishment = components['schemas']['EstablishmentResponse']
export type CompanyInput = components['schemas']['CreateCompanyRequest'] &
  Partial<Pick<Company, 'status'>>
export type EstablishmentInput = Omit<components['schemas']['CreateEstablishmentRequest'], never> &
  Partial<Pick<Establishment, 'status'>>

const COMPANIES = ['companies'] as const
const ESTABLISHMENTS = ['establishments'] as const

export function useCompanies() {
  const api = useApi()
  return useQuery({
    queryKey: COMPANIES,
    queryFn: async () => unwrap(await api.GET('/api/v1/companies')),
  })
}

export function useEstablishments() {
  const api = useApi()
  return useQuery({
    queryKey: ESTABLISHMENTS,
    queryFn: async () => unwrap(await api.GET('/api/v1/establishments')),
  })
}

export function useSaveCompany() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: CompanyInput }) =>
      id
        ? unwrap(
            await api.PUT('/api/v1/companies/{id}', {
              params: { path: { id } },
              body: {
                legalName: input.legalName,
                tradeName: input.tradeName,
                status: input.status ?? 'ACTIVE',
              },
            }),
          )
        : unwrap(await api.POST('/api/v1/companies', { body: input })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: COMPANIES }),
  })
}

export function useSaveEstablishment() {
  const api = useApi()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: EstablishmentInput }) => {
      const { companyId, status, ...data } = input
      return id
        ? unwrap(
            await api.PUT('/api/v1/establishments/{id}', {
              params: { path: { id } },
              body: { ...data, status: status ?? 'ACTIVE' },
            }),
          )
        : unwrap(await api.POST('/api/v1/establishments', { body: { companyId, ...data } }))
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ESTABLISHMENTS }),
  })
}
