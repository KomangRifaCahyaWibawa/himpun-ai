import { ArrowRight, ArrowUpRight, X } from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { Link } from 'react-router'
import { useReducedMotion } from './motion/useReducedMotion'

interface NavItem {
  href: string
  label: string
}

interface MobileNavSheetProps {
  open: boolean
  onClose: () => void
  onNavigate: (href: string) => void
  items: readonly NavItem[]
  isLoggedIn: boolean
}

const SHEET_ID = 'mobile-nav-sheet'
const SHEET_EASE = 'ease-[cubic-bezier(0.22,1,0.36,1)]'

export function MobileNavSheet({
  open,
  onClose,
  onNavigate,
  items,
  isLoggedIn,
}: MobileNavSheetProps) {
  const reduced = useReducedMotion()
  const panelRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const [activeHref, setActiveHref] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => closeButtonRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [open])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const media = window.matchMedia('(min-width: 1024px)')
    const handleMedia = (event: MediaQueryListEvent) => {
      if (event.matches) onClose()
    }
    if (media.matches) onClose()
    media.addEventListener('change', handleMedia)

    return () => {
      document.body.style.overflow = previousOverflow
      media.removeEventListener('change', handleMedia)
    }
  }, [open, onClose])

  useEffect(() => {
    if (!open) return
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onClose()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [open, onClose])

  useEffect(() => {
    if (!open || typeof IntersectionObserver === 'undefined') return
    const entries = items
      .map((item) => ({
        href: item.href,
        element: document.querySelector<HTMLElement>(item.href),
      }))
      .filter(
        (entry): entry is { href: string; element: HTMLElement } =>
          entry.element !== null,
      )
    if (entries.length === 0) return

    const visibleHrefs = new Set<string>()
    const observer = new IntersectionObserver(
      (observerEntries) => {
        for (const entry of observerEntries) {
          const matched = entries.find((item) => item.element === entry.target)
          if (!matched) continue
          if (entry.isIntersecting) visibleHrefs.add(matched.href)
          else visibleHrefs.delete(matched.href)
        }
        const visibleItems = items.filter((item) => visibleHrefs.has(item.href))
        setActiveHref(visibleItems.at(-1)?.href ?? null)
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0 },
    )
    entries.forEach((entry) => observer.observe(entry.element))
    return () => observer.disconnect()
  }, [open, items])

  const handlePanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !panelRef.current) return
    const focusables = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      ),
    )
    if (focusables.length === 0) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const rowDelay = (index: number) =>
    open && !reduced ? `${(index + 1) * 35}ms` : '0ms'
  const actionsDelay = open && !reduced ? `${items.length * 35 + 20}ms` : '0ms'

  return (
    <div
      className="lg:hidden"
      aria-hidden={open ? undefined : true}
      inert={!open}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-[#0F291E]/45 transition-opacity duration-[320ms] ${SHEET_EASE} motion-reduce:transition-none ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />
      <div
        ref={panelRef}
        id={SHEET_ID}
        role="dialog"
        aria-modal="true"
        aria-label="Menu navigasi Himpun"
        onKeyDown={handlePanelKeyDown}
        className={`fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-[24px] bg-[#14532D] text-white shadow-2xl transition-transform duration-[320ms] ${SHEET_EASE} motion-reduce:transition-none ${
          open
            ? '[transform:translateY(0)]'
            : 'pointer-events-none [transform:translateY(100%)]'
        }`}
      >
        <div className="mx-auto w-full max-w-lg px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6">
          <div
            aria-hidden="true"
            className="mx-auto h-1 w-10 rounded-full bg-white/25"
          />
          <div className="mt-3 flex items-center justify-between">
            <p className="text-[11px] font-bold tracking-[0.14em] text-emerald-100/70 uppercase">
              NAVIGASI
            </p>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Tutup menu navigasi"
              className="inline-flex size-9 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Navigasi section" className="mt-4">
            <ol>
              {items.map((item, index) => {
                const active = activeHref === item.href
                return (
                  <li key={item.href} className="border-b border-white/10">
                    <a
                      href={item.href}
                      onClick={(event) => {
                        event.preventDefault()
                        onNavigate(item.href)
                      }}
                      aria-current={active ? 'location' : undefined}
                      style={{ transitionDelay: rowDelay(index) }}
                      className={`group flex min-h-14 items-center gap-3 py-3 transition-[opacity,transform] duration-300 ${SHEET_EASE} motion-reduce:transition-none ${
                        open
                          ? '[transform:translateY(0)] opacity-100'
                          : '[transform:translateY(8px)] opacity-0'
                      }`}
                    >
                      <span className="w-6 shrink-0 text-xs font-semibold tabular-nums text-[#86EFAC]">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`size-1.5 shrink-0 rounded-[1px] bg-[#86EFAC] transition-opacity ${
                          active ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                      <span
                        className={`min-w-0 flex-1 font-serif text-[32px] leading-tight tracking-[-0.01em] transition-colors ${
                          active
                            ? 'text-white'
                            : 'text-white/85 group-hover:text-white'
                        }`}
                      >
                        {item.label}
                      </span>
                      <ArrowUpRight
                        className="size-5 shrink-0 text-white/50 transition-colors group-hover:text-white"
                        aria-hidden="true"
                      />
                    </a>
                  </li>
                )
              })}
            </ol>
          </nav>

          <div
            style={{ transitionDelay: actionsDelay }}
            className={`mt-6 flex flex-col gap-2.5 transition-[opacity,transform] duration-300 ${SHEET_EASE} motion-reduce:transition-none ${
              open
                ? '[transform:translateY(0)] opacity-100'
                : '[transform:translateY(8px)] opacity-0'
            }`}
          >
            {isLoggedIn ? (
              <Link
                to="/app/dashboard"
                onClick={onClose}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#DCFCE7] px-5 py-3 text-sm font-bold text-[#14532D] transition-colors hover:bg-white active:bg-[#BBF7D0]"
              >
                Buka Dashboard
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  onClick={onClose}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#DCFCE7] px-5 py-3 text-sm font-bold text-[#14532D] transition-colors hover:bg-white active:bg-[#BBF7D0]"
                >
                  Daftar UMKM
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/login"
                  onClick={onClose}
                  className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/25 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 active:bg-white/15"
                >
                  Masuk
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
