import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: ReactNode
  className?: string
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface px-6 py-10 text-center ${className}`}
    >
      <span className="flex size-12 items-center justify-center rounded-xl bg-brand-light text-brand-dark">
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-base font-bold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-muted">{description}</p>
      {action && (
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          {action}
        </div>
      )}
    </div>
  )
}
