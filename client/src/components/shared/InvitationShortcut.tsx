import { ArrowRight, MailPlus } from 'lucide-react'
import { Link } from 'react-router'
import { useApp } from '../../store/AppContext'
import { buttonClassName } from '../ui/buttonStyles'

export function InvitationShortcut() {
  const { pendingInvitationCount } = useApp()
  return (
    <section
      aria-label="Undangan group order"
      className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand-dark">
          <MailPlus className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-ink">Undangan group order</h2>
          <p className="mt-0.5 text-sm leading-relaxed text-muted">
            {pendingInvitationCount > 0
              ? `${pendingInvitationCount} undangan masuk menunggu respons Anda.`
              : 'Tidak ada undangan masuk yang menunggu. Kelola undangan dan tautan undangan di menu Undangan.'}
          </p>
        </div>
      </div>
      <Link
        to="/app/invitations"
        className={buttonClassName('secondary', 'shrink-0')}
      >
        Buka Undangan
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </section>
  )
}
