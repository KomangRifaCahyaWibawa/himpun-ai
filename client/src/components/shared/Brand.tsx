import { Link } from 'react-router'

interface BrandProps {
  to?: string
  inverted?: boolean
  className?: string
  onClick?: () => void
}

export function Brand({
  to = '/',
  inverted = false,
  className = '',
  onClick,
}: BrandProps) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center gap-2.5 rounded-lg ${className}`}
    >
      <span
        className={`flex size-8 shrink-0 items-center justify-center rounded-md ${
          inverted ? 'bg-white/10' : 'bg-forest'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-5"
          aria-hidden="true"
          shapeRendering="crispEdges"
        >
          <rect x="3" y="3" width="5" height="5" fill="#BBF7D0" />
          <rect x="3" y="9.5" width="5" height="5" fill="#86EFAC" />
          <rect x="3" y="16" width="5" height="5" fill="#34D399" />
          <rect x="9.5" y="9.5" width="5" height="5" fill="#DCFCE7" />
          <rect x="16" y="3" width="5" height="5" fill="#86EFAC" />
          <rect x="16" y="9.5" width="5" height="5" fill="#34D399" />
          <rect x="16" y="16" width="5" height="5" fill="#059669" />
        </svg>
      </span>
      <span
        className={`text-lg font-extrabold tracking-[-0.02em] whitespace-nowrap ${
          inverted ? 'text-white' : 'text-brand-dark'
        }`}
      >
        Himpun
      </span>
    </Link>
  )
}
