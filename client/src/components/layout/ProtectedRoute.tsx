import { Navigate, Outlet } from 'react-router'
import { useApp } from '../../store/AppContext'

export default function ProtectedRoute() {
  const { currentAccount } = useApp()

  if (!currentAccount) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
