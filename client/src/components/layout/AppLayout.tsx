import {
  Bot,
  ClipboardPlus,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShieldCheck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router'
import { useApp } from '../../store/AppContext'
import { getInitials } from '../../utils/format'
import { Brand } from '../shared/Brand'
import { Button } from '../ui/Button'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

const navItems: NavItem[] = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/products', label: 'Katalog Produk', icon: Package },
  { to: '/app/needs/new', label: 'Ajukan Kebutuhan', icon: ClipboardPlus },
  { to: '/app/procurement', label: 'AI Procurement', icon: Bot },
  { to: '/app/group-orders', label: 'Group Buying', icon: Users },
  { to: '/app/approvals', label: 'Persetujuan', icon: ShieldCheck },
  { to: '/app/orders', label: 'Riwayat Pesanan', icon: History },
]

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { currentAccount, currentBusiness, pendingApprovals, logout } = useApp()
  const navigate = useNavigate()

  function handleLogout() {
    onNavigate?.()
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center px-5 pr-14 lg:pr-5">
        <Brand to="/app/dashboard" />
      </div>

      <nav
        aria-label="Navigasi utama"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        {navItems.map((item) => {
          const Icon = item.icon
          const isApprovals = item.to === '/app/approvals'
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors ${
                  isActive
                    ? 'bg-brand-light font-semibold text-brand-dark'
                    : 'font-medium text-muted hover:bg-canvas hover:text-ink'
                }`
              }
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
              {isApprovals && pendingApprovals.length > 0 && (
                <span className="ml-auto inline-flex min-w-6 items-center justify-center rounded-full border border-amber-300 bg-amber-100 px-1.5 py-0.5 text-xs leading-none font-bold text-amber-900">
                  {pendingApprovals.length}
                  <span className="sr-only"> menunggu persetujuan</span>
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="shrink-0 border-t border-line p-4">
        <div className="flex items-center gap-3">
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white"
            aria-hidden="true"
          >
            {getInitials(currentAccount?.fullName ?? 'UMKM')}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">
              {currentAccount?.fullName ?? 'Pengguna'}
            </p>
            <p className="truncate text-xs text-muted">
              {currentBusiness?.name ?? 'UMKM'}
            </p>
          </div>
        </div>
        <Button
          variant="secondary"
          className="mt-3 w-full"
          onClick={handleLogout}
        >
          <LogOut className="size-4" aria-hidden="true" />
          Keluar
        </Button>
      </div>
    </div>
  )
}

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const mobileDialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = mobileDialogRef.current
    if (!dialog) return
    if (mobileOpen && !dialog.open) {
      dialog.showModal()
    } else if (!mobileOpen && dialog.open) {
      dialog.close()
    }
  }, [mobileOpen])

  const closeMobile = () => setMobileOpen(false)

  return (
    <div className="min-h-dvh bg-canvas">
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        Lewati ke konten utama
      </a>

      <aside
        aria-label="Sidebar navigasi"
        className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-line bg-surface lg:block"
      >
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface px-4 lg:hidden">
        <Brand to="/app/dashboard" />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Buka menu navigasi"
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-line text-ink transition-colors hover:bg-canvas"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
      </header>

      <dialog
        ref={mobileDialogRef}
        id="mobile-navigation"
        aria-label="Navigasi seluler"
        onCancel={(event) => {
          event.preventDefault()
          closeMobile()
        }}
        onClick={(event) => {
          if (event.target === mobileDialogRef.current) closeMobile()
        }}
        className="m-0 h-dvh max-h-none w-80 max-w-[90vw] border-r border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/55"
      >
        {mobileOpen && (
          <div className="relative flex h-full flex-col">
            <button
              type="button"
              onClick={closeMobile}
              aria-label="Tutup menu navigasi"
              className="absolute top-2.5 right-3 z-10 flex size-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
            <SidebarContent onNavigate={closeMobile} />
          </div>
        )}
      </dialog>

      <div className="lg:pl-64">
        <main
          id="konten-utama"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8"
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
