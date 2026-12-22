import { CircleAlert, LoaderCircle, RefreshCw } from 'lucide-react'
import { Button } from '../ui/Button'

interface PageLoadingProps {
  label?: string
  className?: string
}

export function PageLoading({
  label = 'Memuat data...',
  className = '',
}: PageLoadingProps) {
  return (
    <div
      role="status"
      className={`flex flex-col items-center justify-center gap-3 rounded-xl border border-line bg-surface px-6 py-14 text-center ${className}`}
    >
      <LoaderCircle
        className="size-6 animate-spin text-brand"
        aria-hidden="true"
      />
      <p className="text-sm font-medium text-muted">{label}</p>
    </div>
  )
}

interface PageErrorProps {
  title?: string
  message: string
  onRetry?: () => void
  className?: string
}

export function PageError({
  title = 'Gagal memuat data',
  message,
  onRetry,
  className = '',
}: PageErrorProps) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center ${className}`}
    >
      <span className="flex size-12 items-center justify-center rounded-xl bg-red-100 text-red-700">
        <CircleAlert className="size-6" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-base font-bold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-red-800">{message}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-5" onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden="true" />
          Coba lagi
        </Button>
      )}
    </div>
  )
}
