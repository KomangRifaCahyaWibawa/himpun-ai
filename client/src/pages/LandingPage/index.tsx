import {
  ArrowDown,
  ArrowRight,
  Check,
  CheckCircle2,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Link } from 'react-router'
import { Brand } from '../../components/shared/Brand'
import { useApp } from '../../store/AppContext'
import { MobileNavSheet } from './MobileNavSheet'
import { AgentToolTerminal } from './motion/AgentToolTerminal'
import { AiNetworkOpening } from './motion/AiNetworkOpening'
import { BenefitsShowcase } from './motion/BenefitsShowcase'
import { FooterSilhouette } from './motion/FooterSilhouette'
import { ScrollTrigger } from './motion/gsap'
import { HeroFrame } from './motion/HeroFrame'
import { HeroHeadline } from './motion/HeroHeadline'
import { HeroPixelCurtain } from './motion/HeroPixelCurtain'
import { HeroTilt } from './motion/HeroTilt'
import { HeroWorkflow } from './motion/HeroWorkflow'
import {
  destroyLandingScroll,
  initLandingScroll,
  scrollToPageTop,
  scrollToSection,
  setLandingScrollLocked,
} from './motion/landingScroll'
import { MagneticLink } from './motion/MagneticLink'
import { PixelDivider } from './motion/PixelDivider'
import { PixelSweepHeading } from './motion/PixelSweepHeading'
import { PriceOdometer } from './motion/PriceOdometer'
import { ProblemWidgets } from './motion/ProblemWidgets'
import { ProcurementStory } from './motion/ProcurementStory'
import { ScrollScrubText } from './motion/ScrollScrubText'
import { SpecScrollStrip } from './motion/SpecScrollStrip'
import { useCtaMotion } from './motion/useCtaMotion'
import { useHeroIntro } from './motion/useHeroIntro'
import { useReducedMotion } from './motion/useReducedMotion'
import { useScrollProgress } from './motion/useScrollProgress'
import { scenario } from './scenario'

const sectionLinks = [
  { href: '#masalah', label: 'Masalah' },
  { href: '#cara-kerja', label: 'Cara Kerja' },
  { href: '#keunggulan', label: 'Keunggulan' },
  { href: '#ai-agent', label: 'AI Agent' },
]

const primaryCtaClassName =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark active:bg-forest'
// Tombol CTA navbar: ramping di mobile (h-8) agar ada ruang bernapas di dalam
// pill, lalu kembali ke ukuran penuh mulai breakpoint md ke atas.
const navCtaClassName =
  'nav-cta inline-flex h-8 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-brand-dark active:bg-forest md:h-11 md:min-h-11 md:px-5 md:py-2.5 md:text-sm md:font-semibold'
const secondaryCtaClassName =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-brand-accent/40 hover:bg-cloud active:bg-brand-light'
const ghostNavLinkClassName =
  'inline-flex min-h-11 items-center justify-center rounded-full px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-cloud hover:text-brand-dark'
const lightButtonOnDarkClassName =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-light'

const skipLinkClassName =
  'sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[110] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white'

const trustPoints = [
  'Harga dari data supplier',
  'Persetujuan semua peserta',
  'Rincian biaya terbuka',
]

function Eyebrow({
  children,
  onDark = false,
}: {
  children: ReactNode
  onDark?: boolean
}) {
  return (
    <p
      className={`flex items-center gap-2.5 text-xs font-bold tracking-[0.18em] uppercase ${
        onDark ? 'text-pixel-2' : 'text-brand'
      }`}
    >
      <span className="flex items-center gap-0.5" aria-hidden="true">
        <span className={`size-1.5 ${onDark ? 'bg-pixel-3' : 'bg-brand-accent'}`} />
        <span
          className={`size-1.5 ${onDark ? 'bg-pixel-4' : 'bg-brand-accent/70'}`}
        />
        <span className={`size-1.5 ${onDark ? 'bg-brand-light' : 'bg-brand'}`} />
      </span>
      {children}
    </p>
  )
}

export default function LandingPage() {
  const { profile, currentBusiness } = useApp()
  const reduced = useReducedMotion()
  const { stage: introStage, skip: skipIntro } = useHeroIntro(reduced)
  const introPlaying = !reduced && introStage === 'running'
  const heroSectionRef = useRef<HTMLElement>(null)
  const headerRef = useRef<HTMLElement>(null)
  const navProgressRef = useRef<HTMLSpanElement>(null)
  const ctaSectionRef = useRef<HTMLElement>(null)
  const [navState, setNavState] = useState({ scrolled: false, dark: false })
  useScrollProgress(heroSectionRef, {
    start: 0,
    end: -0.1,
    property: '--hero-scroll',
  })
  useCtaMotion(ctaSectionRef, reduced)
  const product = scenario.product
  const unit = product.unit
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const navTriggerRef = useRef<HTMLButtonElement>(null)
  const wasMobileNavOpenRef = useRef(false)
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), [])
  const toggleMobileNav = useCallback(
    () => setMobileNavOpen((current) => !current),
    [],
  )
  const scrollToTop = useCallback(
    () => scrollToPageTop(!reduced),
    [reduced],
  )

  // Lenis hanya hidup selama Landing Page ter-mount.
  useLayoutEffect(() => {
    if (reduced) return
    initLandingScroll()
    return () => destroyLandingScroll()
  }, [reduced])

  // Kunci scroll selama kurtain intro hero berjalan.
  useLayoutEffect(() => {
    setLandingScrollLocked(!reduced && introStage !== 'done')
  }, [introStage, reduced])

  // Segarkan posisi ScrollTrigger setelah intro selesai / font siap.
  useLayoutEffect(() => {
    if (introStage !== 'done') return
    let active = true
    const refresh = () => {
      if (active) ScrollTrigger.refresh()
    }
    const frame = requestAnimationFrame(refresh)
    document.fonts?.ready.then(refresh).catch(() => {})
    return () => {
      active = false
      cancelAnimationFrame(frame)
    }
  }, [introStage])

  // Status navbar adaptif + progress bar scroll.
  useEffect(() => {
    const header = headerRef.current
    const bar = navProgressRef.current
    if (!header) return
    let frame = 0
    let lastScrolled = false
    let lastDark = false

    const update = () => {
      frame = 0
      const doc = document.documentElement
      const scrolledY = window.scrollY || doc.scrollTop || 0
      const scrolled = scrolledY > 24
      let dark = false
      const darkSection = document.getElementById('ai-agent')
      if (darkSection) {
        const rect = darkSection.getBoundingClientRect()
        const probeY = 44
        dark = rect.top <= probeY && rect.bottom >= probeY
      }
      if (scrolled !== lastScrolled || dark !== lastDark) {
        lastScrolled = scrolled
        lastDark = dark
        setNavState({ scrolled, dark })
      }
      if (bar) {
        const max = Math.max(1, doc.scrollHeight - window.innerHeight)
        const progress = Math.min(1, Math.max(0, scrolledY / max))
        bar.style.transform = `scaleX(${progress.toFixed(4)})`
      }
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('load', schedule)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('load', schedule)
    }
  }, [])

  useEffect(() => {
    if (wasMobileNavOpenRef.current && !mobileNavOpen) {
      navTriggerRef.current?.focus({ preventScroll: true })
    }
    wasMobileNavOpenRef.current = mobileNavOpen
  }, [mobileNavOpen])

  const navigateToSection = useCallback(
    (href: string) => {
      const delay = mobileNavOpen ? (reduced ? 0 : 80) : 0
      setMobileNavOpen(false)
      window.setTimeout(
        () => {
          if (scrollToSection(href)) {
            window.history.replaceState(null, '', href)
          }
        },
        delay,
      )
    },
    [mobileNavOpen, reduced],
  )

  return (
    <div className="min-h-dvh bg-canvas" data-hero-stage={introStage}>
      {introPlaying ? <HeroPixelCurtain /> : null}
      {introPlaying ? (
        <button
          type="button"
          onClick={() => {
            skipIntro()
            requestAnimationFrame(() => {
              document
                .getElementById('konten-utama')
                ?.focus({ preventScroll: true })
            })
          }}
          className="fixed right-4 bottom-4 z-[110] inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-surface/95 px-4 py-2 text-sm font-semibold text-ink shadow-lg transition-colors hover:bg-cloud focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Lewati intro
        </button>
      ) : null}
      {!introPlaying ? (
        <a href="#konten-utama" className={skipLinkClassName}>
          Lewati ke konten utama
        </a>
      ) : null}

      {/* Floating Pill Navbar */}
      <header
        ref={headerRef}
        inert={introPlaying}
        data-scrolled={navState.scrolled ? 'true' : 'false'}
        data-dark={navState.dark ? 'true' : 'false'}
        style={{ '--hero-reveal-delay': '560ms' } as CSSProperties}
        className={`landing-nav hero-hide-intro hero-reveal fixed inset-x-0 top-3 px-3 sm:top-4 sm:px-6 ${
          mobileNavOpen ? 'z-50' : 'z-40'
        }`}
      >
        <div className="nav-pill relative mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 rounded-full border border-line/80 bg-surface/90 px-2.5 shadow-[0_10px_30px_-18px_rgba(15,41,30,0.35)] backdrop-blur-md sm:h-16 sm:gap-3 sm:px-4">
          <Brand
            to="/"
            onClick={scrollToTop}
            inverted={navState.dark}
            className="nav-brand"
          />

          <nav
            aria-label="Navigasi halaman"
            className="hidden items-center gap-0.5 lg:flex"
          >
            {sectionLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(event) => {
                  event.preventDefault()
                  navigateToSection(link.href)
                }}
                className="nav-link inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-medium text-muted transition-colors hover:bg-cloud hover:text-brand-dark"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {profile ? (
              <Link
                to="/app/dashboard"
                className={navCtaClassName}
                aria-label={
                  currentBusiness
                    ? `Buka Dashboard ${currentBusiness.name}`
                    : 'Buka Dashboard'
                }
              >
                <span className="sm:hidden">Dashboard</span>
                <span className="hidden sm:inline">Buka Dashboard</span>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className={`nav-ghost ${ghostNavLinkClassName} max-lg:hidden`}
                >
                  Masuk
                </Link>
                <Link to="/register" className={navCtaClassName}>
                  <span className="sm:hidden">Daftar</span>
                  <span className="hidden sm:inline">Daftar UMKM</span>
                </Link>
              </>
            )}
            <button
              ref={navTriggerRef}
              type="button"
              onClick={toggleMobileNav}
              aria-label={
                mobileNavOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'
              }
              aria-expanded={mobileNavOpen}
              aria-controls="mobile-nav-sheet"
              className={`nav-toggle inline-flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 motion-reduce:transition-none md:size-11 lg:hidden ${
                mobileNavOpen
                  ? 'border-brand/30 bg-brand-light text-brand-dark'
                  : 'border-line bg-surface text-brand hover:bg-cloud'
              }`}
            >
              <span
                className="relative flex size-[15px] items-center justify-center"
                aria-hidden="true"
              >
                <span
                  className={`grid grid-cols-2 gap-[3px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    mobileNavOpen
                      ? '[transform:scale(0)]'
                      : '[transform:scale(1)]'
                  }`}
                >
                  {[0, 1, 2, 3].map((pixel) => (
                    <span
                      key={pixel}
                      className="size-1.5 rounded-[1px] bg-current"
                    />
                  ))}
                </span>
                <span
                  className={`absolute h-[2px] w-4 rounded-full bg-current transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    mobileNavOpen
                      ? '[transform:rotate(45deg)] opacity-100'
                      : '[transform:rotate(0deg)] opacity-0'
                  }`}
                />
                <span
                  className={`absolute h-[2px] w-4 rounded-full bg-current transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    mobileNavOpen
                      ? '[transform:rotate(-45deg)] opacity-100'
                      : '[transform:rotate(0deg)] opacity-0'
                  }`}
                />
              </span>
            </button>
          </div>
          <span aria-hidden="true" className="nav-progress">
            <span ref={navProgressRef} className="nav-progress-fill" />
          </span>
        </div>
      </header>

      <MobileNavSheet
        open={mobileNavOpen}
        onClose={closeMobileNav}
        onNavigate={navigateToSection}
        items={sectionLinks}
        isLoggedIn={Boolean(profile)}
      />

      <main
        id="konten-utama"
        tabIndex={-1}
        inert={introPlaying}
        className="focus:outline-none"
      >
        {/* Hero */}
        <section
          ref={heroSectionRef}
          className="relative isolate overflow-hidden border-b border-line bg-canvas"
        >
          <HeroFrame reduced={reduced} />
          <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 pt-28 pb-16 sm:px-6 sm:pt-32 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:gap-12 lg:px-8 lg:pt-36 lg:pb-24">
            <div className="hero-hide-intro min-w-0">
              <div className="hero-reveal">
                <Eyebrow>Pengadaan kolektif untuk UMKM</Eyebrow>
              </div>
              <HeroHeadline stage={introStage} reduced={reduced} />
              <p
                style={{ '--hero-reveal-delay': '430ms' } as CSSProperties}
                className="hero-reveal mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg"
              >
                Gabungkan kebutuhan pengadaan usaha Anda dengan UMKM lain yang
                spesifikasinya sama. Himpun membandingkan harga dari data
                supplier, membagi biaya secara terbuka, dan menahan pesanan
                sampai semua peserta setuju.
              </p>

              <div
                style={{ '--hero-reveal-delay': '480ms' } as CSSProperties}
                className="hero-reveal mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap"
              >
                {profile ? (
                  <Link to="/app/dashboard" className={primaryCtaClassName}>
                    Buka Dashboard
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <Link to="/register" className={primaryCtaClassName}>
                    Daftar UMKM
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                )}
                <a
                  href="#cara-kerja"
                  className={secondaryCtaClassName}
                  onClick={(event) => {
                    event.preventDefault()
                    navigateToSection('#cara-kerja')
                  }}
                >
                  Lihat cara kerja
                  <ArrowDown className="size-4" aria-hidden="true" />
                </a>
              </div>

              {!profile && (
                <p
                  style={{ '--hero-reveal-delay': '530ms' } as CSSProperties}
                  className="hero-reveal mt-4 text-sm text-muted"
                >
                  Sudah punya akun?{' '}
                  <Link
                    to="/login"
                    className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline"
                  >
                    Masuk di sini
                  </Link>
                </p>
              )}

              <ul
                style={{ '--hero-reveal-delay': '570ms' } as CSSProperties}
                className="hero-reveal mt-8 flex flex-wrap gap-x-5 gap-y-2.5 text-sm text-ink"
              >
                {trustPoints.map((point) => (
                  <li key={point} className="flex items-center gap-1.5">
                    <CheckCircle2
                      className="size-4 shrink-0 text-brand-accent"
                      aria-hidden="true"
                    />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div
              style={{ '--hero-reveal-delay': '430ms' } as CSSProperties}
              className="hero-hide-intro hero-reveal mx-auto w-full min-w-0 max-w-xl lg:max-w-none"
            >
              <div className="hero-scroll-preview">
                <HeroTilt reduced={reduced}>
                  <HeroWorkflow
                    active={introStage !== 'running'}
                    reduced={reduced}
                  />
                </HeroTilt>
              </div>
            </div>
          </div>
        </section>

        <SpecScrollStrip />

        {/* Reading Illumination */}
        <section
          aria-label="Ringkasan cara kerja Himpun"
          className="border-b border-line bg-surface"
        >
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
            <ScrollScrubText
              text="Himpun mencocokkan spesifikasi yang sama, menjumlahkan kebutuhan, membandingkan harga grosir dari data supplier, lalu menahan pesanan sampai persetujuan semua peserta lengkap."
              keywords={['spesifikasi', 'harga grosir', 'persetujuan']}
              className="font-serif text-3xl leading-[1.22] tracking-[-0.01em] text-ink sm:text-4xl lg:text-[3.15rem]"
            />
          </div>
        </section>

        {/* Masalah */}
        <section
          id="masalah"
          aria-labelledby="masalah-heading"
          className="scroll-mt-28 border-b border-line bg-canvas"
        >
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-14 lg:px-8 lg:py-24">
            <div className="min-w-0">
              <Eyebrow>Masalah</Eyebrow>
              <PixelSweepHeading
                id="masalah-heading"
                className="mt-4 font-serif text-4xl leading-[1.05] tracking-[-0.01em] text-ink sm:text-5xl"
              >
                <span className="block">Beli sedikit,</span>
                <span className="block text-brand italic">
                  harga tetap eceran.
                </span>
              </PixelSweepHeading>
              <p className="mt-5 text-base leading-relaxed text-muted sm:text-lg">
                Kebutuhan tiap kedai sering hanya 100–250 pcs. Jumlah itu belum
                mencapai tier harga grosir, padahal spesifikasinya sering sama
                persis dengan UMKM lain.
              </p>
              <p className="mt-3 text-base leading-relaxed text-muted">
                Tanpa koordinasi, setiap usaha membeli sendiri dengan harga
                eceran. Himpun mengumpulkan kebutuhan yang cocok, lalu membaca
                tier harga dari data supplier untuk mendapatkan harga yang lebih
                rendah.
              </p>
              <p className="mt-6 border-l-2 border-brand-light pl-4 text-sm leading-relaxed text-muted">
                {scenario.participants
                  .map((item) => `${item.name} ${item.quantity} ${unit}`)
                  .join(', ')}{' '}
                sama-sama membutuhkan produk yang sama: {product.name}.
              </p>
            </div>

            <div className="min-w-0">
              <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_24px_60px_-42px_rgba(15,41,30,0.45)]">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
                  <div>
                    <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">
                      Contoh simulasi
                    </p>
                    <p className="mt-1 text-base font-bold text-ink">
                      {product.name} · {scenario.totalQuantity} {unit}
                    </p>
                  </div>
                  <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-[11px] font-semibold text-muted">
                    Data simulasi
                  </span>
                </div>

                <div className="divide-y divide-line">
                  <div className="flex flex-wrap items-end justify-between gap-3 px-5 py-5 sm:px-6">
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                        Kebutuhan terkumpul
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        100 + 150 + 250 {unit} dari tiga UMKM
                      </p>
                    </div>
                    <PriceOdometer
                      value={scenario.totalQuantity}
                      suffix={unit}
                      label="Kebutuhan terkumpul"
                      className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl"
                    />
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-3 px-5 py-5 sm:px-6">
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                        Harga per unit
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        Eceran → harga grosir tier 400–599 {unit}
                      </p>
                    </div>
                    <PriceOdometer
                      value={scenario.unitPrice}
                      oldValue={scenario.smallUnitPrice}
                      prefix="Rp"
                      suffix={`/${unit}`}
                      label="Harga per unit"
                      className="text-2xl font-extrabold tracking-tight text-brand-dark sm:text-3xl"
                    />
                  </div>

                  <div className="flex flex-wrap items-end justify-between gap-3 px-5 py-5 sm:px-6">
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                        Total pembelian
                      </p>
                      <p className="mt-1 text-sm text-muted">
                        Total beli sendiri → total belanja bersama
                      </p>
                    </div>
                    <PriceOdometer
                      value={scenario.totalAmount}
                      oldValue={scenario.ownTotal}
                      prefix="Rp"
                      label="Total pembelian"
                      className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2 bg-forest px-5 py-5 text-white min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between sm:px-6">
                  <div>
                    <p className="text-sm font-semibold text-green-50">
                      Potensi penghematan bersama
                    </p>
                    <p className="mt-0.5 text-[11px] text-green-200/85">
                      Dihitung dari tier harga simulasi.
                    </p>
                  </div>
                  <PriceOdometer
                    value={scenario.savings}
                    prefix="Rp"
                    label="Potensi penghematan bersama"
                    className="text-2xl font-extrabold tracking-tight text-pixel-2"
                  />
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                Ilustrasi tier simulasi: 100–199 {unit} Rp1.000/{unit}, 200–399{' '}
                {unit} Rp900/{unit}, 400–599 {unit} Rp800/{unit}. Harga diambil
                dari data supplier simulasi, bukan dikarang AI.
              </p>
              <ProblemWidgets />
            </div>
          </div>
        </section>

        {/* Cara kerja */}
        <section
          id="cara-kerja"
          aria-labelledby="cara-kerja-heading"
          className="scroll-mt-28 border-b border-line bg-surface"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="max-w-3xl">
              <Eyebrow>Cara kerja</Eyebrow>
              <PixelSweepHeading
                id="cara-kerja-heading"
                className="mt-4 font-serif text-4xl leading-[1.05] tracking-[-0.01em] text-ink sm:text-5xl lg:text-[3.5rem]"
              >
                Empat langkah dari kebutuhan ke pesanan kolektif.
              </PixelSweepHeading>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
                Anda tetap memegang keputusan akhir. AI Agent hanya mencocokkan,
                menghitung, dan membandingkan berdasarkan data yang tercatat.
              </p>
            </div>
            <ProcurementStory />
          </div>
        </section>

        <BenefitsShowcase />

        <PixelDivider />

        {/* AI Agent */}
        <section
          id="ai-agent"
          aria-labelledby="ai-agent-heading"
          className="relative scroll-mt-28 overflow-hidden bg-forest text-white"
        >
          <AiNetworkOpening reduced={reduced} />
          <div className="relative z-10 mx-auto grid max-w-6xl gap-12 px-4 pt-9 pb-16 sm:px-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-center lg:gap-16 lg:px-8 lg:pt-12 lg:pb-24">
            <div className="min-w-0">
              <Eyebrow onDark>AI Procurement Agent</Eyebrow>
              <PixelSweepHeading
                id="ai-agent-heading"
                className="mt-4 font-serif text-4xl leading-[1.05] tracking-[-0.01em] text-white sm:text-5xl"
              >
                Agent yang memperlihatkan prosesnya, bukan kotak chat hitam.
              </PixelSweepHeading>
              <p className="mt-5 text-base leading-relaxed text-green-100 sm:text-lg">
                Setiap langkah AI Agent tampil sebagai ringkasan tool calling:
                data apa yang dibaca, bagaimana kebutuhan dicocokkan, supplier
                mana yang termurah, dan draft apa yang dibuat.
              </p>
              <ul className="mt-6 space-y-3 text-sm leading-relaxed text-green-50">
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-pixel-3"
                    aria-hidden="true"
                  />
                  Harga dan nama supplier hanya diambil dari tool data, bukan
                  dikarang model.
                </li>
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-pixel-3"
                    aria-hidden="true"
                  />
                  Yang ditampilkan hanya ringkasan tindakan dan hasil tool—bukan
                  chain-of-thought internal AI.
                </li>
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-pixel-3"
                    aria-hidden="true"
                  />
                  Draft tetap berstatus menunggu persetujuan sampai semua peserta
                  memutuskan.
                </li>
              </ul>
              <Link
                to={profile ? '/app/procurement' : '/register'}
                className={`${lightButtonOnDarkClassName} mt-8`}
              >
                {profile ? 'Buka AI Procurement' : 'Coba AI Agent'}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="min-w-0">
              <AgentToolTerminal reduced={reduced} />
              <p className="mt-3 text-xs leading-relaxed text-green-200/80">
                Data supplier, harga, dan status di atas adalah simulasi.
              </p>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section
          ref={ctaSectionRef}
          aria-labelledby="cta-heading"
          className="relative overflow-hidden border-b border-line bg-canvas"
        >
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-end lg:gap-16 lg:px-8">
            <div className="min-w-0">
              <div className="cta-reveal-item">
                <Eyebrow>Mulai sekarang</Eyebrow>
              </div>
              <h2
                id="cta-heading"
                className="cta-heading mt-4 font-serif text-4xl leading-[1.02] tracking-[-0.01em] text-ink sm:text-5xl lg:text-6xl"
              >
                Satu kebutuhan kecil.
                <span className="block text-brand italic">
                  Daya beli lebih besar.
                </span>
              </h2>
            </div>
            <div className="min-w-0">
              <p className="cta-reveal-item text-base leading-relaxed text-muted sm:text-lg">
                Mulai dari satu kebutuhan produk. Himpun akan mencocokkannya
                dengan kebutuhan UMKM lain yang spesifikasinya sama dan
                menunjukkan harga grosir dari data supplier—sebelum Anda
                memutuskan.
              </p>
              <div className="cta-reveal-item mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {profile ? (
                  <MagneticLink to="/app/dashboard" className={primaryCtaClassName}>
                    Buka Dashboard
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </MagneticLink>
                ) : (
                  <>
                    <MagneticLink to="/register" className={primaryCtaClassName}>
                      Daftar UMKM
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </MagneticLink>
                    <Link to="/login" className={secondaryCtaClassName}>
                      Masuk
                    </Link>
                  </>
                )}
              </div>
              <p className="cta-reveal-item mt-4 text-xs leading-relaxed text-muted">
                Akun dan data usaha Anda tersimpan di database Supabase.
                Ilustrasi alur AI Agent di halaman ini adalah simulasi.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer
        inert={introPlaying}
        className="landing-footer relative overflow-hidden bg-surface"
      >
        <FooterSilhouette reduced={reduced} />
        <div className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.8fr)]">
            <div>
              <Brand to="/" onClick={scrollToTop} />
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                Platform pengadaan kolektif untuk UMKM: gabungkan kebutuhan,
                bandingkan harga supplier dengan AI Agent, dan setujui draft
                bersama sebelum pesanan difinalisasi.
              </p>
            </div>

            <nav aria-label="Navigasi footer">
              <p className="text-xs font-bold tracking-wider text-muted uppercase">
                Jelajahi
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {sectionLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={(event) => {
                        event.preventDefault()
                        navigateToSection(link.href)
                      }}
                      className="text-muted transition-colors hover:text-brand-dark"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div>
              <p className="text-xs font-bold tracking-wider text-muted uppercase">
                Akun
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {profile ? (
                  <li>
                    <Link
                      to="/app/dashboard"
                      className="text-muted transition-colors hover:text-brand-dark"
                    >
                      Buka Dashboard
                    </Link>
                  </li>
                ) : (
                  <>
                    <li>
                      <Link
                        to="/login"
                        className="text-muted transition-colors hover:text-brand-dark"
                      >
                        Masuk
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/register"
                        className="text-muted transition-colors hover:text-brand-dark"
                      >
                        Daftar UMKM
                      </Link>
                    </li>
                  </>
                )}
                <li>
                  <Link
                    to="/app/products"
                    className="text-muted transition-colors hover:text-brand-dark"
                  >
                    Katalog Produk
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-xs leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between">
            <p>© 2026 Himpun. Prototype MVP untuk UMKM.</p>
            <p>
              Ilustrasi harga, supplier, dan status di halaman ini adalah
              simulasi.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
