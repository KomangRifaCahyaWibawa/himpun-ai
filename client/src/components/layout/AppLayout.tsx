import {
  Bot,
  ClipboardPlus,
  History,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  MailPlus,
  Package,
  ShieldCheck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { getErrorMessage } from '../../services/api'
import { useApp } from '../../store/AppContext'
import { navigateWithTransition } from '../../transitions/pageTransition'
import { getInitials } from '../../utils/format'
import { Brand } from '../shared/Brand'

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
  { to: '/app/invitations', label: 'Undangan', icon: MailPlus },
  { to: '/app/orders', label: 'Riwayat Pesanan', icon: History },
]

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const {
    profile,
    currentBusiness,
    pendingApprovalCount,
    pendingInvitationCount,
    logout,
  } = useApp()
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState<string | null>(null)

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
    setLogoutError(null)
    try {
      await logout()
      onNavigate?.()
      navigateWithTransition('/login', { replace: true })
    } catch (error) {
      setLogoutError(
        getErrorMessage(error, 'Gagal keluar. Silakan coba lagi.'),
      )
      setLoggingOut(false)
    }
  }

  return (
    <div className="flex h-full flex-col bg-forest text-white">
      <div
        className={`flex h-16 shrink-0 items-center border-b border-white/10 px-5 ${
          onNavigate ? 'pr-14' : ''
        }`}
      >
        <Brand to="/app/dashboard" inverted onClick={onNavigate} />
      </div>

      <nav
        aria-label="Navigasi utama"
        className="flex-1 overflow-y-auto px-3 py-5"
      >
        <p className="px-3 text-[10px] font-bold tracking-[0.16em] text-emerald-100/65 uppercase">
          Menu utama
        </p>
        <ul className="mt-2.5 space-y-0.5">
          {navItems.map((item, index) => {
            const Icon = item.icon
            const isApprovals = item.to === '/app/approvals'
            const isInvitations = item.to === '/app/invitations'
            return (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `group flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors duration-200 focus-visible:outline-[#86EFAC] motion-reduce:transition-none ${
                      isActive
                        ? 'bg-white/10 font-semibold text-white'
                        : 'font-medium text-emerald-50/75 hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`w-4 shrink-0 text-[10px] font-semibold tabular-nums ${
                          isActive
                            ? 'text-[#86EFAC]'
                            : 'text-emerald-100/60 group-hover:text-emerald-100/80'
                        }`}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`size-1.5 shrink-0 rounded-[1px] bg-[#86EFAC] transition-opacity ${
                          isActive ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                      <Icon
                        className="size-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {item.label}
                      </span>
                      {isApprovals && pendingApprovalCount > 0 && (
                        <span className="ml-auto inline-flex min-w-6 shrink-0 items-center justify-center rounded-full border border-amber-200/60 bg-amber-100 px-1.5 py-0.5 text-[11px] leading-none font-bold text-amber-950 tabular-nums">
                          {pendingApprovalCount}
                          <span className="sr-only">
                            {' '}
                            menunggu persetujuan
                          </span>
                        </span>
                      )}
                      {isInvitations && pendingInvitationCount > 0 && (
                        <span className="ml-auto inline-flex min-w-6 shrink-0 items-center justify-center rounded-full border border-emerald-200/70 bg-[#DCFCE7] px-1.5 py-0.5 text-[11px] leading-none font-bold text-[#14532D] tabular-nums">
                          {pendingInvitationCount}
                          <span className="sr-only">
                            {' '}
                            undangan menunggu respons
                          </span>
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <span
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#DCFCE7] text-xs font-bold text-[#14532D]"
            aria-hidden="true"
          >
            {getInitials(profile?.fullName ?? 'UMKM')}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {profile?.fullName ?? 'Pengguna'}
            </p>
            <p className="truncate text-xs text-emerald-100/65">
              {currentBusiness?.name ?? 'UMKM'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold text-white/90 transition-colors duration-200 hover:border-white/25 hover:bg-white/10 hover:text-white focus-visible:outline-[#86EFAC] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
        >
          {loggingOut ? (
            <LoaderCircle
              className="size-4 animate-spin"
              aria-hidden="true"
            />
          ) : (
            <LogOut className="size-4" aria-hidden="true" />
          )}
          {loggingOut ? 'Keluar...' : 'Keluar'}
        </button>
        {logoutError && (
          <p role="alert" className="mt-2 text-xs text-red-200">
            {logoutError}
          </p>
        )}
      </div>
    </div>
  )
}

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const mobileDialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const { refreshPendingApprovals, refreshPendingInvitations } = useApp()
  const location = useLocation()

  useEffect(() => {
    void refreshPendingApprovals()
    void refreshPendingInvitations()
  }, [location.pathname, refreshPendingApprovals, refreshPendingInvitations])

  useEffect(() => {
    const dialog = mobileDialogRef.current
    if (!dialog) return
    if (mobileOpen && !dialog.open) {
      dialog.showModal()
    } else if (!mobileOpen && dialog.open) {
      dialog.close()
      triggerRef.current?.focus()
    }
  }, [mobileOpen])

  useEffect(() => {
    if (!mobileOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const media = window.matchMedia('(min-width: 1024px)')
    const handleMedia = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileOpen(false)
    }
    media.addEventListener('change', handleMedia)

    return () => {
      document.body.style.overflow = previousOverflow
      media.removeEventListener('change', handleMedia)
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
        className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-white/10 bg-forest lg:block"
      >
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface px-4 lg:hidden">
        <Brand to="/app/dashboard" />
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label={
            mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'
          }
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-brand transition-colors duration-200 hover:bg-cloud motion-reduce:transition-none"
        >
          <span
            className="grid grid-cols-2 gap-[3px]"
            aria-hidden="true"
          >
            {[0, 1, 2, 3].map((pixel) => (
              <span
                key={pixel}
                className="size-1.5 rounded-[1px] bg-current"
              />
            ))}
          </span>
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
        className="app-drawer m-0 h-dvh max-h-none w-[min(20rem,85vw)] max-w-none border-r border-white/10 bg-forest p-0 text-white shadow-2xl backdrop:bg-[#0F291E]/60"
      >
        {mobileOpen && (
          <div className="relative flex h-full flex-col">
            <button
              type="button"
              onClick={closeMobile}
              aria-label="Tutup menu navigasi"
              className="absolute top-2.5 right-3 z-10 inline-flex size-11 items-center justify-center rounded-full text-white/75 transition-colors duration-200 hover:bg-white/10 hover:text-white focus-visible:outline-[#86EFAC] motion-reduce:transition-none"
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
