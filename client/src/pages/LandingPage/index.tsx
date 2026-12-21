import {
  ArrowDown,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Handshake,
  ReceiptText,
  type LucideIcon,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Link } from 'react-router'
import { Brand } from '../../components/shared/Brand'
import { StatusBadge } from '../../components/shared/StatusBadge'
import { useApp } from '../../store/AppContext'
import { formatRupiah, getInitials } from '../../utils/format'
import { MobileNavSheet } from './MobileNavSheet'
import { LetterWave } from './motion/LetterWave'
import { PixelCloudCanvas } from './motion/PixelCloudCanvas'
import { PixelDivider } from './motion/PixelDivider'
import { PixelSweepHeading } from './motion/PixelSweepHeading'
import { PriceOdometer } from './motion/PriceOdometer'
import { ProcurementStory } from './motion/ProcurementStory'
import { ScrollScrubText } from './motion/ScrollScrubText'
import { SpecScrollStrip } from './motion/SpecScrollStrip'
import { useReducedMotion } from './motion/useReducedMotion'
import { scenario } from './scenario'

const sectionLinks = [
  { href: '#masalah', label: 'Masalah' },
  { href: '#cara-kerja', label: 'Cara Kerja' },
  { href: '#keunggulan', label: 'Keunggulan' },
  { href: '#ai-agent', label: 'AI Agent' },
]

const primaryCtaClassName =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark active:bg-forest'
const secondaryCtaClassName =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-brand-accent/40 hover:bg-cloud active:bg-brand-light'
const ghostNavLinkClassName =
  'inline-flex min-h-11 items-center justify-center rounded-full px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-cloud hover:text-brand-dark'
const lightButtonOnDarkClassName =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-light'

const skipLinkClassName =
  'sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white'

const trustPoints = [
  'Harga dari data supplier',
  'Persetujuan semua peserta',
  'Rincian biaya terbuka',
]

const benefits: Array<{ icon: LucideIcon; title: string; description: string }> = [
  {
    icon: CircleDollarSign,
    title: 'Harga dari data supplier, bukan karangan AI',
    description:
      'AI Agent membaca tier harga yang tercatat. Jika jumlah belum masuk tier mana pun, Agent menampilkan alternatif dan tidak memaksakan draft.',
  },
  {
    icon: Handshake,
    title: 'Persetujuan manusia tetap wajib',
    description:
      'Draft tidak dapat difinalisasi sebelum semua peserta menyetujui. Penolakan wajib disertai alasan dan menghentikan pesanan.',
  },
  {
    icon: ReceiptText,
    title: 'Rincian biaya yang bisa diverifikasi',
    description:
      'Setiap UMKM membayar sesuai jumlah kebutuhannya dengan harga unit yang sama. Total dan pembagian biaya ditampilkan terbuka.',
  },
]

const agentSteps = [
  {
    tool: 'get_business_needs',
    label: 'Mengambil kebutuhan UMKM',
    summary: `3 kebutuhan aktif dari ${scenario.participantCount} UMKM untuk ${scenario.product.name}.`,
  },
  {
    tool: 'find_matching_products',
    label: 'Mencocokkan produk & spesifikasi',
    summary: `${scenario.participantCount} kebutuhan cocok: ${scenario.product.size}, ${scenario.product.material}, satuan ${scenario.product.unit}.`,
  },
  {
    tool: 'calculate_group_order',
    label: 'Menghitung kebutuhan kolektif',
    summary: `Total ${scenario.totalQuantity} ${scenario.product.unit}: ${scenario.participants
      .map((item) => `${item.name} ${item.quantity}`)
      .join(', ')}.`,
  },
  {
    tool: 'compare_supplier_prices',
    label: 'Membandingkan harga supplier',
    summary: `${scenario.bestQuote?.supplierName ?? 'Supplier terpilih'} terendah: ${formatRupiah(scenario.unitPrice)}/${scenario.product.unit} untuk tier ${scenario.bestQuote?.minQuantity ?? 400}–${scenario.bestQuote?.maxQuantity ?? 599} ${scenario.product.unit}.`,
  },
  {
    tool: 'create_order_draft',
    label: 'Membuat draft group order',
    summary: `Draft ${scenario.draftNumber} dibuat: ${scenario.totalQuantity} × ${formatRupiah(scenario.unitPrice)} = ${formatRupiah(scenario.totalAmount)}. Menunggu persetujuan ${scenario.participantCount} UMKM.`,
  },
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
  const { currentAccount, currentBusiness } = useApp()
  const reduced = useReducedMotion()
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
  const scrollToTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: reduced ? 'auto' : 'smooth' })
  }

  useEffect(() => {
    if (wasMobileNavOpenRef.current && !mobileNavOpen) {
      navTriggerRef.current?.focus({ preventScroll: true })
    }
    wasMobileNavOpenRef.current = mobileNavOpen
  }, [mobileNavOpen])

  const navigateToSection = useCallback(
    (href: string) => {
      setMobileNavOpen(false)
      const target = document.querySelector<HTMLElement>(href)
      if (!target) return
      window.setTimeout(
        () => {
          target.scrollIntoView({
            behavior: reduced ? 'auto' : 'smooth',
            block: 'start',
          })
        },
        reduced ? 0 : 70,
      )
    },
    [reduced],
  )

  return (
    <div className="min-h-dvh bg-canvas">
      <a href="#konten-utama" className={skipLinkClassName}>
        Lewati ke konten utama
      </a>

      {/* Floating Pill Navbar */}
      <header
        className={`fixed inset-x-0 top-3 px-3 sm:top-4 sm:px-6 ${
          mobileNavOpen ? 'z-50' : 'z-40'
        }`}
      >
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-2 rounded-full border border-line/80 bg-surface/90 px-2.5 shadow-[0_10px_30px_-18px_rgba(15,41,30,0.35)] backdrop-blur-md sm:h-16 sm:gap-3 sm:px-4">
          <Brand to="/" onClick={scrollToTop} />

          <nav
            aria-label="Navigasi halaman"
            className="hidden items-center gap-0.5 lg:flex"
          >
            {sectionLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-medium text-muted transition-colors hover:bg-cloud hover:text-brand-dark"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {currentAccount ? (
              <Link
                to="/app/dashboard"
                className={primaryCtaClassName}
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
                  className={`${ghostNavLinkClassName} max-lg:hidden`}
                >
                  Masuk
                </Link>
                <Link to="/register" className={primaryCtaClassName}>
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
              className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 motion-reduce:transition-none lg:hidden ${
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
        </div>
      </header>

      <MobileNavSheet
        open={mobileNavOpen}
        onClose={closeMobileNav}
        onNavigate={navigateToSection}
        items={sectionLinks}
        isLoggedIn={Boolean(currentAccount)}
      />

      <main id="konten-utama" tabIndex={-1} className="focus:outline-none">
        {/* Hero */}
        <section className="relative isolate overflow-hidden border-b border-line bg-canvas">
          <PixelCloudCanvas />
          <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 pt-28 pb-16 sm:px-6 sm:pt-32 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:gap-12 lg:px-8 lg:pt-36 lg:pb-24">
            <div className="min-w-0">
              <Eyebrow>Pengadaan kolektif untuk UMKM</Eyebrow>
              <h1
                aria-label="Satukan kebutuhan usaha, jangkau harga grosir."
                className="mt-5 font-serif text-[2.4rem] leading-[1.04] tracking-[-0.01em] text-ink sm:text-5xl xl:text-[3.5rem]"
              >
                <span className="block">
                  <LetterWave text="Satukan kebutuhan usaha," baseDelay={0} step={16} />
                </span>
                <span className="block text-brand italic">
                  <LetterWave text="jangkau harga grosir." baseDelay={280} step={16} />
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                Gabungkan kebutuhan pengadaan usaha Anda dengan UMKM lain yang
                spesifikasinya sama. Himpun membandingkan harga dari data
                supplier, membagi biaya secara terbuka, dan menahan pesanan
                sampai semua peserta setuju.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {currentAccount ? (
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
                <a href="#cara-kerja" className={secondaryCtaClassName}>
                  Lihat cara kerja
                  <ArrowDown className="size-4" aria-hidden="true" />
                </a>
              </div>

              {!currentAccount && (
                <p className="mt-4 text-sm text-muted">
                  Sudah punya akun?{' '}
                  <Link
                    to="/login"
                    className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline"
                  >
                    Masuk di sini
                  </Link>
                </p>
              )}

              <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5 text-sm text-ink">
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

            <div className="mx-auto w-full min-w-0 max-w-xl lg:max-w-none">
              <div className="relative overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_28px_70px_-42px_rgba(15,41,30,0.55)]">
                <div className="flex flex-col gap-3 border-b border-line px-5 py-4 min-[440px]:flex-row min-[440px]:items-start min-[440px]:justify-between sm:px-6">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-light font-serif text-lg font-bold text-brand-dark"
                      aria-hidden="true"
                    >
                      H
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] leading-snug font-bold tracking-[0.14em] text-muted uppercase">
                        Draft group order · {scenario.draftNumber}
                      </p>
                      <p className="mt-1 text-base leading-snug font-bold text-ink">
                        {product.name}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status="pending_approval" className="self-start" />
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-canvas/70 px-5 py-2.5 text-xs text-muted sm:px-6">
                  <span className="font-semibold text-ink">{product.size}</span>
                  <span
                    className="size-1 rounded-[1px] bg-brand-accent"
                    aria-hidden="true"
                  />
                  <span>{product.material}</span>
                  <span
                    className="size-1 rounded-[1px] bg-brand-accent"
                    aria-hidden="true"
                  />
                  <span>Satuan {unit}</span>
                </div>

                <div className="grid grid-cols-2 gap-px border-b border-line bg-line">
                  <div className="bg-surface px-4 py-4 sm:px-6">
                    <p className="text-xs text-muted">Total kebutuhan</p>
                    <p className="mt-1 text-xl font-extrabold tracking-tight tabular-nums text-ink sm:text-2xl">
                      {scenario.totalQuantity}{' '}
                      <span className="text-sm font-semibold text-muted">
                        {unit}
                      </span>
                    </p>
                  </div>
                  <div className="bg-surface px-4 py-4 sm:px-6">
                    <p className="text-xs text-muted">Harga grosir terpilih</p>
                    <p className="mt-1 text-xl font-extrabold tracking-tight tabular-nums whitespace-nowrap text-brand-dark sm:text-2xl">
                      {formatRupiah(scenario.unitPrice)}
                      <span className="text-sm font-semibold text-muted">
                        /{unit}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="px-5 py-4 sm:px-6">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <p className="font-bold tracking-wider text-muted uppercase">
                      Peserta & pembagian
                    </p>
                    <p className="tabular-nums text-muted">
                      {scenario.approvedCount}/{scenario.participantCount}{' '}
                      disetujui
                    </p>
                  </div>
                  <div
                    className="mt-3 flex h-2 overflow-hidden rounded-full bg-canvas"
                    aria-hidden="true"
                  >
                    {scenario.participants.map((participant, index) => (
                      <span
                        key={participant.id}
                        className={
                          index === 0
                            ? 'bg-brand'
                            : index === 1
                              ? 'bg-brand-accent'
                              : 'bg-pixel-3'
                        }
                        style={{ flexGrow: participant.quantity }}
                      />
                    ))}
                  </div>
                  <ul className="mt-4 space-y-3">
                    {scenario.participants.map((participant, index) => (
                      <li
                        key={participant.id}
                        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                              index === 0
                                ? 'bg-brand text-white'
                                : index === 1
                                  ? 'bg-brand-accent text-white'
                                  : 'bg-pixel-2 text-brand-dark'
                            }`}
                            aria-hidden="true"
                          >
                            {getInitials(participant.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink">
                              {participant.name}
                            </p>
                            <p className="text-xs tabular-nums text-muted">
                              {participant.quantity} {unit} ·{' '}
                              {formatRupiah(participant.share)}
                            </p>
                          </div>
                        </div>
                        {participant.approved ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-800">
                            <CheckCircle2 className="size-3" aria-hidden="true" />
                            Disetujui
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            <Clock3 className="size-3" aria-hidden="true" />
                            Menunggu
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col gap-1 bg-forest px-5 py-4 text-white sm:flex-row sm:items-end sm:justify-between sm:px-6">
                  <div>
                    <p className="text-xs font-semibold text-green-100">
                      Total group order · {scenario.totalQuantity} {unit} ×{' '}
                      {formatRupiah(scenario.unitPrice)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-green-200/90">
                      {scenario.approvedCount} dari {scenario.participantCount}{' '}
                      peserta sudah setuju.
                    </p>
                  </div>
                  <p className="text-2xl font-extrabold tracking-tight tabular-nums whitespace-nowrap">
                    {formatRupiah(scenario.totalAmount)}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                Data simulasi. Pesanan belum dapat difinalisasi sebelum semua
                peserta menyetujui.
              </p>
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

        {/* Keunggulan */}
        <section
          id="keunggulan"
          aria-labelledby="keunggulan-heading"
          className="scroll-mt-28 border-b border-line bg-surface"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:grid lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16 lg:px-8 lg:py-24">
            <div className="min-w-0">
              <Eyebrow>Keunggulan</Eyebrow>
              <PixelSweepHeading
                id="keunggulan-heading"
                className="mt-4 font-serif text-4xl leading-[1.05] tracking-[-0.01em] text-ink sm:text-5xl"
              >
                Harga grosir tanpa kehilangan kendali.
              </PixelSweepHeading>
              <p className="mt-5 text-base leading-relaxed text-muted">
                Tiga prinsip yang membedakan Himpun dari grup chat pengadaan atau
                chatbot biasa.
              </p>
            </div>

            <ul className="mt-10 divide-y divide-line border-t border-line lg:mt-0">
              {benefits.map((benefit, index) => {
                const Icon = benefit.icon
                return (
                  <li
                    key={benefit.title}
                    className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 py-6 sm:gap-5"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-brand-light bg-cloud text-brand-dark">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold tracking-[0.16em] text-muted uppercase">
                        0{index + 1}
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-ink">
                        {benefit.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
                        {benefit.description}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>

        <PixelDivider />

        {/* AI Agent */}
        <section
          id="ai-agent"
          aria-labelledby="ai-agent-heading"
          className="relative scroll-mt-28 overflow-hidden bg-forest text-white"
        >
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-center lg:gap-16 lg:px-8 lg:py-24">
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
                to={currentAccount ? '/app/procurement' : '/register'}
                className={`${lightButtonOnDarkClassName} mt-8`}
              >
                {currentAccount ? 'Buka AI Procurement' : 'Coba AI Agent'}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="min-w-0">
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-surface text-ink shadow-[0_32px_70px_-36px_rgba(0,0,0,0.65)]">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
                      <Bot className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink">
                        Jejak tool calling
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {scenario.product.name} · {scenario.totalQuantity} {unit}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] leading-none font-semibold whitespace-nowrap text-amber-800">
                    <Clock3 className="size-3.5" aria-hidden="true" />
                    Menunggu persetujuan
                  </span>
                </div>

                <ol className="divide-y divide-line">
                  {agentSteps.map((step, index) => (
                    <li key={step.tool} className="flex gap-3 px-5 py-3.5">
                      <span
                        className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-brand-light text-[11px] font-extrabold text-brand-dark"
                        aria-hidden="true"
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="text-sm font-semibold text-ink">
                            {step.label}
                          </p>
                          <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-muted">
                            {step.tool}
                          </code>
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                          {step.summary}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="flex flex-col gap-1 border-t border-line bg-canvas px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs text-muted">
                      Total draft · {scenario.totalQuantity} {unit} ×{' '}
                      {formatRupiah(scenario.unitPrice)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Belum dapat difinalisasi sebelum {scenario.participantCount}
                      /{scenario.participantCount} peserta setuju.
                    </p>
                  </div>
                  <p className="text-lg font-extrabold tracking-tight tabular-nums whitespace-nowrap text-ink">
                    {formatRupiah(scenario.totalAmount)}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-green-200/80">
                Data supplier, harga, dan status di atas adalah simulasi.
              </p>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section
          aria-labelledby="cta-heading"
          className="border-b border-line bg-canvas"
        >
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-end lg:gap-16 lg:px-8">
            <div className="min-w-0">
              <Eyebrow>Mulai sekarang</Eyebrow>
              <h2
                id="cta-heading"
                className="mt-4 font-serif text-4xl leading-[1.02] tracking-[-0.01em] text-ink sm:text-5xl lg:text-6xl"
              >
                Satu kebutuhan kecil.
                <span className="block text-brand italic">
                  Daya beli lebih besar.
                </span>
              </h2>
            </div>
            <div className="min-w-0">
              <p className="text-base leading-relaxed text-muted sm:text-lg">
                Mulai dari satu kebutuhan produk. Himpun akan mencocokkannya
                dengan kebutuhan UMKM lain yang spesifikasinya sama dan
                menunjukkan harga grosir dari data supplier—sebelum Anda
                memutuskan.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {currentAccount ? (
                  <Link to="/app/dashboard" className={primaryCtaClassName}>
                    Buka Dashboard
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <>
                    <Link to="/register" className={primaryCtaClassName}>
                      Daftar UMKM
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                    <Link to="/login" className={secondaryCtaClassName}>
                      Masuk
                    </Link>
                  </>
                )}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-muted">
                Mode demo: akun, data supplier, harga, dan status transaksi
                merupakan simulasi yang tersimpan di browser Anda.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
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
                {currentAccount ? (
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
              Seluruh harga, supplier, dan status pada demo adalah data simulasi.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
