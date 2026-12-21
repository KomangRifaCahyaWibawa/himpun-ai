import type { ReactNode } from 'react'

interface PageHeaderProps {
  eyebrow?: string
  title: string
  description?: string
  actions?: ReactNode
  className?: string
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className = '',
}: PageHeaderProps) {
  return (
    <header
      className={`flex flex-col gap-5 border-b border-line pb-7 sm:flex-row sm:items-end sm:justify-between ${className}`}
    >
      <div className="max-w-2xl min-w-0">
        {eyebrow && (
          <div className="flex items-center gap-2">
            <span className="flex gap-[3px]" aria-hidden="true">
              <span className="size-1.5 rounded-[1px] bg-brand" />
              <span className="size-1.5 rounded-[1px] bg-pixel-3" />
            </span>
            <p className="text-xs font-bold tracking-[0.16em] text-brand uppercase">
              {eyebrow}
            </p>
          </div>
        )}
        <h1
          className={`${eyebrow ? 'mt-2' : ''} font-serif text-4xl leading-[1.02] tracking-[-0.01em] break-words text-ink sm:text-5xl`}
        >
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-2xl text-base text-muted">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {actions}
        </div>
      )}
    </header>
  )
}
