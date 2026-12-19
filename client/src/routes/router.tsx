import { createBrowserRouter, Navigate } from 'react-router'
import AppLayout from '../components/layout/AppLayout'
import ProtectedRoute from '../components/layout/ProtectedRoute'
import ApprovalDetailPage from '../pages/Approval/DetailPage'
import ApprovalsPage from '../pages/Approval'
import LoginPage from '../pages/Auth/LoginPage'
import RegisterPage from '../pages/Auth/RegisterPage'
import DashboardPage from '../pages/Dashboard'
import GroupOrderDetailPage from '../pages/GroupBuying/DetailPage'
import GroupBuyingPage from '../pages/GroupBuying'
import LandingPage from '../pages/LandingPage'
import NeedsPage from '../pages/Needs'
import NotFoundPage from '../pages/NotFound'
import OrdersPage from '../pages/Orders'
import ProcurementPage from '../pages/Procurement'
import ProductsPage from '../pages/Products'

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  {
    path: '/app',
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/app/dashboard" replace /> },
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'products', element: <ProductsPage /> },
          { path: 'needs/new', element: <NeedsPage /> },
          { path: 'procurement', element: <ProcurementPage /> },
          { path: 'group-orders', element: <GroupBuyingPage /> },
          {
            path: 'group-orders/:orderId',
            element: <GroupOrderDetailPage />,
          },
          { path: 'approvals', element: <ApprovalsPage /> },
          { path: 'approvals/:approvalId', element: <ApprovalDetailPage /> },
          { path: 'orders', element: <OrdersPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
