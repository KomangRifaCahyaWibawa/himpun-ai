import {
  BadgeCheck,
  CheckCircle2,
  CircleDot,
  Clock3,
  FileText,
  TriangleAlert,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import type {
  ApprovalStatus,
  GroupOrderStatus,
  InvitationStatus,
  NeedStatus,
} from '../../types'

type BadgeStatus =
  | ApprovalStatus
  | GroupOrderStatus
  | InvitationStatus
  | NeedStatus
type BadgeTone = 'success' | 'warning' | 'danger' | 'brand' | 'neutral'

const statusConfig: Record<
  BadgeStatus,
  { label: string; tone: BadgeTone; icon: LucideIcon }
> = {
  pending: { label: 'Menunggu', tone: 'warning', icon: Clock3 },
  pending_approval: {
    label: 'Menunggu Persetujuan',
    tone: 'warning',
    icon: Clock3,
  },
  approved: { label: 'Disetujui', tone: 'success', icon: CheckCircle2 },
  rejected: { label: 'Ditolak', tone: 'danger', icon: XCircle },
  needs_revision: {
    label: 'Ditolak',
    tone: 'danger',
    icon: TriangleAlert,
  },
  finalized: { label: 'Selesai', tone: 'brand', icon: BadgeCheck },
  draft: { label: 'Draft', tone: 'neutral', icon: FileText },
  open: { label: 'Aktif', tone: 'brand', icon: CircleDot },
  matched: { label: 'Terhubung', tone: 'brand', icon: CircleDot },
  drafted: { label: 'Dalam Draft', tone: 'neutral', icon: FileText },
  accepted: { label: 'Diterima', tone: 'success', icon: CheckCircle2 },
  declined: { label: 'Ditolak', tone: 'danger', icon: XCircle },
  cancelled: { label: 'Dibatalkan', tone: 'neutral', icon: XCircle },
  expired: { label: 'Kedaluwarsa', tone: 'neutral', icon: Clock3 },
}

const toneClassNames: Record<BadgeTone, string> = {
  success: 'border-green-200 bg-green-50 text-green-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-800',
  danger: 'border-red-200 bg-red-50 text-red-700',
  brand: 'border-brand-light bg-brand-light text-brand-dark',
  neutral: 'border-line bg-canvas text-ink',
}

interface StatusBadgeProps {
  status: BadgeStatus
  className?: string
}

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const config = statusConfig[status]
  const Icon = config.icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs leading-none font-semibold whitespace-nowrap ${toneClassNames[config.tone]} ${className}`}
    >
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {config.label}
    </span>
  )
}
