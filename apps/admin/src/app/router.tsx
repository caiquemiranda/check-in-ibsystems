import { createBrowserRouter } from 'react-router'
import { LoginPage } from '@/features/auth/login-page'
import { RequireAuth } from '@/features/auth/require-auth'
import { HomePage } from '@/features/home/home-page'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <RequireAuth />,
    children: [{ index: true, element: <HomePage /> }],
  },
])
