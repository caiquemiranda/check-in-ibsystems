import { createBrowserRouter, type RouteObject } from 'react-router'
import { LoginPage } from '@/features/auth/login-page'
import { RequireAuth } from '@/features/auth/require-auth'
import { AppLayout } from './layout/app-layout'
import { plannedItems } from './navigation'

export const routes: RouteObject[] = [
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            index: true,
            lazy: async () => ({
              Component: (await import('@/features/dashboard/dashboard-page')).DashboardPage,
            }),
          },
          {
            path: 'marcacoes',
            lazy: async () => ({
              Component: (await import('@/features/punches/punches-page')).PunchesPage,
            }),
          },
          {
            path: 'ocorrencias',
            lazy: async () => ({
              Component: (await import('@/features/occurrences/occurrences-page')).OccurrencesPage,
            }),
          },
          {
            path: 'empresas',
            lazy: async () => ({
              Component: (await import('@/features/companies/companies-page')).CompaniesPage,
            }),
          },
          {
            path: 'funcionarios',
            lazy: async () => ({
              Component: (await import('@/features/employees/employees-page')).EmployeesPage,
            }),
          },
          {
            path: 'locais',
            lazy: async () => ({
              Component: (await import('@/features/locations/locations-page')).LocationsPage,
            }),
          },
          ...plannedItems.map((item) => ({
            path: item.path,
            lazy: async () => {
              const { PlannedPage } = await import('@/features/placeholder/planned-page')
              return {
                Component: () => <PlannedPage title={item.title} milestone={item.milestone!} />,
              }
            },
          })),
          {
            path: '*',
            lazy: async () => ({
              Component: (await import('@/features/placeholder/not-found-page')).NotFoundPage,
            }),
          },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
