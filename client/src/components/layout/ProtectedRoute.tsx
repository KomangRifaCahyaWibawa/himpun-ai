import { CircleAlert, LoaderCircle, RefreshCw } from 'lucide-react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useApp } from '../../store/AppContext'
import { isPageTransitioning } from '../../transitions/pageTransition'
import { withReturnTo } from '../../utils/returnTo'
import { Brand } from '../shared/Brand'
import { Button } from '../ui/Button'

export default function ProtectedRoute() {
  const { authStatus, authError, retryAuth } = useApp()
  const location = useLocation()

  if (authStatus === 'loading') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas px-4 text-center">
        <Brand />
        <div
          role="status"
          className="flex items-center gap-2 text-sm font-medium text-muted"
        >
          <LoaderCircle
            className="size-4 animate-spin text-brand"
            aria-hidden="true"
          />
          Memeriksa sesi Anda...
        </div>
      </div>
    )
  }

  if (authStatus === 'error') {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-12 text-center">
        <Brand />
        <div
          role="alert"
          className="mt-8 w-full max-w-md rounded-xl border border-red-200 bg-red-50 px-6 py-8"
        >
          <CircleAlert
            className="mx-auto size-8 text-red-600"
            aria-hidden="true"
          />
          <h1 className="mt-3 font-serif text-2xl text-ink">
            Gagal memeriksa sesi
          </h1>
          <p className="mt-2 text-sm text-red-800">
            {authError ?? 'Terjadi kesalahan saat menghubungi server.'}
          </p>
          <Button className="mt-5" onClick={retryAuth}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Coba lagi
          </Button>
        </div>
      </main>
    )
  }

  if (authStatus === 'anonymous' && !isPageTransitioning()) {
    return (
      <Navigate
        to={withReturnTo(
          '/login',
          `${location.pathname}${location.search}${location.hash}`,
        )}
        replace
      />
    )
  }

  if (authStatus === 'incomplete' && !isPageTransitioning()) {
    return (
      <Navigate
        to={withReturnTo(
          '/register?complete=1',
          `${location.pathname}${location.search}${location.hash}`,
        )}
        replace
      />
    )
  }

  return <Outlet />
}
