import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import AppLayout from '../components/layout/AppLayout'
import ProtectedRoute from '../components/layout/ProtectedRoute'

// Halaman dimuat per rute supaya chunk awal tetap kecil.
const page = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await load()).default,
})

export const router = createBrowserRouter([
  { path: '/', lazy: page(() => import('../pages/LandingPage')) },
  { path: '/login', lazy: page(() => import('../pages/Auth/LoginPage')) },
  { path: '/register', lazy: page(() => import('../pages/Auth/RegisterPage')) },
  {
    path: '/invite/:token',
    lazy: page(() => import('../pages/Invitations/InviteLinkPage')),
  },
  {
    path: '/app',
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/app/dashboard" replace /> },
          { path: 'dashboard', lazy: page(() => import('../pages/Dashboard')) },
          { path: 'products', lazy: page(() => import('../pages/Products')) },
          { path: 'needs/new', lazy: page(() => import('../pages/Needs')) },
          {
            path: 'procurement',
            lazy: page(() => import('../pages/Procurement')),
          },
          {
            path: 'group-orders',
            lazy: page(() => import('../pages/GroupBuying')),
          },
          {
            path: 'group-orders/:orderId',
            lazy: page(() => import('../pages/GroupBuying/DetailPage')),
          },
          {
            path: 'approvals',
            lazy: page(() => import('../pages/Approval')),
          },
          {
            path: 'approvals/:approvalId',
            lazy: page(() => import('../pages/Approval/DetailPage')),
          },
          {
            path: 'invitations',
            lazy: page(() => import('../pages/Invitations')),
          },
          { path: 'orders', lazy: page(() => import('../pages/Orders')) },
        ],
      },
    ],
  },
  { path: '*', lazy: page(() => import('../pages/NotFound')) },
])
