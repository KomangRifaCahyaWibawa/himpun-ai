import { Leaf } from 'lucide-react'
import { Link } from 'react-router'

interface BrandProps {
  to?: string
  inverted?: boolean
  className?: string
}

export function Brand({
  to = '/',
  inverted = false,
  className = '',
}: BrandProps) {
  return (
    <Link
      to={to}
      className={`inline-flex min-h-11 items-center gap-2.5 rounded-lg ${className}`}
    >
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
          inverted ? 'bg-brand-light text-brand-dark' : 'bg-brand text-white'
        }`}
      >
        <Leaf className="size-5" strokeWidth={2.4} aria-hidden="true" />
      </span>
      <span
        className={`text-lg font-extrabold tracking-tight whitespace-nowrap ${
          inverted ? 'text-white' : 'text-brand-dark'
        }`}
      >
        BelanjaBareng
      </span>
      <span
        className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold tracking-wider uppercase ${
          inverted
            ? 'bg-white/15 text-brand-light'
            : 'bg-brand-light text-brand-dark'
        }`}
      >
        AI
      </span>
    </Link>
  )
}
