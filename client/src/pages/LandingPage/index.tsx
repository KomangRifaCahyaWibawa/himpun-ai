import {
  ArrowRight,
  BadgeCheck,
  Bot,
  Check,
  CheckCircle2,
  CircleDollarSign,
  ClipboardPlus,
  Clock3,
  Handshake,
  ReceiptText,
  Scale,
  ScanSearch,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { Brand } from '../../components/shared/Brand'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { seedData } from '../../data/dummy'
import { useApp } from '../../store/AppContext'
import { formatRupiah, getInitials } from '../../utils/format'
import { getBestQuote, getSupplierQuotes } from '../../utils/pricing'

const sectionLinks = [
  { href: '#masalah', label: 'Masalah' },
  { href: '#cara-kerja', label: 'Cara Kerja' },
  { href: '#keunggulan', label: 'Keunggulan' },
  { href: '#ai-agent', label: 'AI Agent' },
]

const eyebrowClassName =
  'text-xs font-bold tracking-[0.16em] text-brand uppercase'

const lightButtonOnDarkClassName =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-light'
const outlineButtonOnDarkClassName =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/35 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10'

// Ilustrasi hero dan perbandingan dihitung dari data demo yang sama dengan
// kalkulator harga, sehingga angka di landing selalu konsisten.
const scenarioProduct =
  seedData.products.find((product) => product.id === 'p1') ??
  seedData.products[0]
if (!scenarioProduct) throw new Error('Katalog demo kosong')

const scenarioSupplierRefs = seedData.suppliers.map(({ id, name }) => ({
  id,
  name,
}))
const scenarioApprovedIds = new Set(['biz-1', 'biz-2'])
const scenario = [
  { businessId: 'biz-1', quantity: 100 },
  { businessId: 'biz-2', quantity: 150 },
  { businessId: 'biz-3', quantity: 250 },
].map(({ businessId, quantity }) => {
  const business = seedData.businesses.find((item) => item.id === businessId)
  const ownBest = getBestQuote(
    getSupplierQuotes(
      seedData.supplierPrices,
      scenarioProduct.id,
      scenarioSupplierRefs,
      quantity,
    ),
  )
  return {
    id: businessId,
    name: business?.name ?? 'UMKM',
    quantity,
    ownUnitPrice: ownBest?.unitPrice ?? 0,
    ownTotal: ownBest?.total ?? 0,
    approved: scenarioApprovedIds.has(businessId),
  }
})
const scenarioTotalQuantity = scenario.reduce(
  (sum, item) => sum + item.quantity,
  0,
)
const scenarioQuotes = getSupplierQuotes(
  seedData.supplierPrices,
  scenarioProduct.id,
  scenarioSupplierRefs,
  scenarioTotalQuantity,
)
const scenarioBest = getBestQuote(scenarioQuotes)
const scenarioUnitPrice = scenarioBest?.unitPrice ?? 0
const scenarioTotal = scenarioBest?.total ?? 0
const scenarioOwnTotal = scenario.reduce((sum, item) => sum + item.ownTotal, 0)
const scenarioSavings = scenarioOwnTotal - scenarioTotal

const steps: Array<{ icon: LucideIcon; title: string; description: string }> =
  [
    {
      icon: ClipboardPlus,
      title: 'Ajukan kebutuhan',
      description:
        'Pilih produk dari katalog, isi jumlah, dan periksa spesifikasi yang tersimpan otomatis: kategori, ukuran, bahan, dan satuan.',
    },
    {
      icon: ScanSearch,
      title: 'AI Agent mencocokkan',
      description:
        'Agent membaca kebutuhan aktif semua UMKM dan hanya mencocokkan spesifikasi yang benar-benar sama.',
    },
    {
      icon: Scale,
      title: 'Bandingkan harga supplier',
      description:
        'Jumlah kebutuhan diagregasi, lalu harga tier semua supplier dibandingkan. Harga diambil dari data, bukan karangan AI.',
    },
    {
      icon: ShieldCheck,
      title: 'Setujui, lalu finalisasi',
      description:
        'Setiap peserta menerima draft dan harus setuju. Satu penolakan menghentikan finalisasi sampai kebutuhan ditinjau ulang.',
    },
  ]

const benefits: Array<{ icon: LucideIcon; title: string; description: string }> =
  [
    {
      icon: CircleDollarSign,
      title: 'Harga dari data supplier, bukan karangan AI',
      description:
        'AI Agent membandingkan tier harga yang tercatat di data supplier. Jika jumlah belum masuk tier mana pun, Agent menampilkan alternatif dan tidak memaksakan draft.',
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
        'Setiap UMKM membayar jumlah kebutuhannya sendiri dengan harga unit yang sama. Total dan pembagian biaya ditampilkan terbuka.',
    },
  ]

const agentSteps = [
  {
    tool: 'get_business_needs',
    label: 'Mengambil kebutuhan UMKM',
    summary: `3 kebutuhan aktif dari 3 UMKM untuk ${scenarioProduct.name}.`,
  },
  {
    tool: 'find_matching_products',
    label: 'Mencocokkan produk & spesifikasi',
    summary: `3 kebutuhan cocok: ${scenarioProduct.size}, ${scenarioProduct.material}, satuan ${scenarioProduct.unit}.`,
  },
  {
    tool: 'calculate_group_order',
    label: 'Menghitung kebutuhan kolektif',
    summary: `Total ${scenarioTotalQuantity} ${scenarioProduct.unit}: ${scenario
      .map((item) => `${item.name} ${item.quantity}`)
      .join(', ')}.`,
  },
  {
    tool: 'compare_supplier_prices',
    label: 'Membandingkan harga supplier',
    summary: `${scenarioBest?.supplierName ?? 'Supplier terpilih'} terendah: ${formatRupiah(scenarioUnitPrice)}/${scenarioProduct.unit} untuk tier ${scenarioBest?.minQuantity ?? 400}–${scenarioBest?.maxQuantity ?? 599} ${scenarioProduct.unit}.`,
  },
  {
    tool: 'create_order_draft',
    label: 'Membuat draft group order',
    summary: `Draft GO-2026-003 dibuat: ${scenarioTotalQuantity} × ${formatRupiah(scenarioUnitPrice)} = ${formatRupiah(scenarioTotal)}. Menunggu persetujuan 3 UMKM.`,
  },
]

const skipLinkClassName =
  'sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white'

export default function LandingPage() {
  const { currentAccount, currentBusiness } = useApp()

  return (
    <div className="min-h-dvh bg-canvas">
      <a href="#konten-utama" className={skipLinkClassName}>
        Lewati ke konten utama
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-canvas">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Brand to="/" />

          <nav
            aria-label="Navigasi halaman"
            className="hidden items-center gap-1 lg:flex"
          >
            {sectionLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {currentAccount ? (
              <Link
                to="/app/dashboard"
                className={buttonClassName('primary', 'max-[359px]:hidden')}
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
                  className={buttonClassName('ghost', 'max-sm:hidden')}
                >
                  Masuk
                </Link>
                <Link
                  to="/register"
                  className={buttonClassName('primary', 'max-[359px]:hidden')}
                >
                  Daftar UMKM
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="konten-utama" tabIndex={-1} className="focus:outline-none">
        {/* Hero */}
        <section className="border-b border-line">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-12 lg:px-8 lg:py-20">
            <div className="enter-rise min-w-0 max-w-xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-brand-light bg-brand-light/60 px-3 py-1 text-xs font-bold tracking-wide text-brand-dark">
                <Bot className="size-3.5" aria-hidden="true" />
                AI Procurement Agent untuk UMKM
              </p>
              <h1 className="mt-5 text-4xl leading-[1.06] font-extrabold tracking-tight text-ink sm:text-5xl xl:text-6xl">
                Buy Together.
                <span className="block text-brand">Save Smarter.</span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
                Gabungkan kebutuhan pembelian UMKM dan temukan peluang harga
                grosir dengan bantuan AI—harga dari data supplier, persetujuan
                tetap di tangan Anda.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                {currentAccount ? (
                  <Link
                    to="/app/dashboard"
                    className={buttonClassName('primary')}
                  >
                    Buka Dashboard
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <Link to="/register" className={buttonClassName('primary')}>
                    Daftar UMKM Sekarang
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                )}
                <a href="#cara-kerja" className={buttonClassName('secondary')}>
                  Lihat Cara Kerja
                </a>
              </div>

              {!currentAccount && (
                <p className="mt-4 text-sm text-muted">
                  Sudah punya akun?{' '}
                  <Link
                    to="/login"
                    className="font-semibold text-brand underline-offset-4 hover:underline"
                  >
                    Masuk di sini
                  </Link>
                </p>
              )}

              <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2.5 text-sm text-ink">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2
                    className="size-4 shrink-0 text-brand-accent"
                    aria-hidden="true"
                  />
                  Harga dari data supplier
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2
                    className="size-4 shrink-0 text-brand-accent"
                    aria-hidden="true"
                  />
                  Persetujuan semua peserta
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2
                    className="size-4 shrink-0 text-brand-accent"
                    aria-hidden="true"
                  />
                  Rincian biaya terbuka
                </li>
              </ul>
            </div>

            <div className="enter-rise enter-rise-late mx-auto w-full min-w-0 max-w-xl lg:max-w-none">
              <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_20px_50px_-30px_rgba(20,83,45,0.45)]">
                <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand-dark">
                      <Users className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] leading-snug font-bold tracking-[0.12em] text-muted uppercase">
                        Draft group order · GO-2026-003
                      </p>
                      <p className="mt-0.5 text-base font-bold text-ink">
                        {scenarioProduct.name}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] leading-none font-semibold whitespace-nowrap text-amber-800">
                    <Clock3 className="size-3.5" aria-hidden="true" />
                    Menunggu Persetujuan
                  </span>
                </div>

                <div className="flex items-start gap-2 border-b border-line bg-brand-light/40 px-5 py-2.5 text-xs leading-relaxed font-medium text-brand-dark">
                  <Bot
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  Disusun AI Agent dari 3 kebutuhan aktif ·{' '}
                  {scenarioProduct.size}, {scenarioProduct.material},{' '}
                  {scenarioProduct.unit}
                </div>

                <dl className="grid grid-cols-1 gap-3 border-b border-line px-5 py-4 min-[420px]:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted">Supplier terpilih</dt>
                    <dd className="mt-0.5 text-sm font-bold text-ink">
                      {scenarioBest?.supplierName ?? 'Supplier'}
                    </dd>
                  </div>
                  <div className="min-[420px]:text-right">
                    <dt className="text-xs text-muted">Tier harga</dt>
                    <dd className="mt-0.5 text-sm font-bold text-ink">
                      {scenarioBest?.minQuantity ?? 400}–
                      {scenarioBest?.maxQuantity ?? 599}{' '}
                      {scenarioProduct.unit} ·{' '}
                      {formatRupiah(scenarioUnitPrice)}/{scenarioProduct.unit}
                    </dd>
                  </div>
                </dl>

                <ul className="space-y-3.5 px-5 py-4">
                  {scenario.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-canvas text-[11px] font-bold text-ink"
                          aria-hidden="true"
                        >
                          {getInitials(item.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink">
                            {item.name}
                          </p>
                          <p className="text-xs text-muted">
                            {item.quantity} {scenarioProduct.unit} ×{' '}
                            {formatRupiah(scenarioUnitPrice)}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2.5">
                        <span className="text-sm font-bold text-ink">
                          {formatRupiah(
                            item.quantity * scenarioUnitPrice,
                          )}
                        </span>
                        {item.approved ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-800">
                            <CheckCircle2
                              className="size-3"
                              aria-hidden="true"
                            />
                            Disetujui
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            <Clock3 className="size-3" aria-hidden="true" />
                            Menunggu
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-col gap-1.5 bg-brand-dark px-5 py-4 text-white sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold text-green-100">
                      Total group order · {scenarioTotalQuantity}{' '}
                      {scenarioProduct.unit} × {formatRupiah(scenarioUnitPrice)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-green-200/90">
                      Setiap UMKM membayar sesuai jumlah kebutuhannya.
                    </p>
                  </div>
                  <p className="text-2xl font-extrabold tracking-tight">
                    {formatRupiah(scenarioTotal)}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-line bg-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-ink">
                    Perbandingan supplier untuk {scenarioTotalQuantity}{' '}
                    {scenarioProduct.unit}
                  </p>
                  <span className="shrink-0 text-[11px] text-muted">
                    Harga/{scenarioProduct.unit}
                  </span>
                </div>
                <ul className="mt-3 grid grid-cols-3 gap-2">
                  {scenarioQuotes.map((quote) => {
                    const isBest = quote.supplierId === scenarioBest?.supplierId
                    return (
                      <li
                        key={quote.supplierId}
                        className={`rounded-lg border px-2.5 py-2.5 ${
                          isBest
                            ? 'border-brand-light bg-brand-light/50'
                            : 'border-line bg-canvas'
                        }`}
                      >
                        <p className="text-[11px] leading-snug font-medium text-muted">
                          {quote.supplierName}
                        </p>
                        <p
                          className={`mt-1 text-sm font-extrabold ${
                            isBest ? 'text-brand-dark' : 'text-ink'
                          }`}
                        >
                          {quote.unitPrice !== null
                            ? formatRupiah(quote.unitPrice)
                            : '—'}
                        </p>
                        {isBest && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-brand-dark">
                            <BadgeCheck
                              className="size-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            Termurah
                          </p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Masalah */}
        <section
          id="masalah"
          aria-labelledby="masalah-heading"
          className="scroll-mt-20 border-b border-line bg-surface"
        >
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14 lg:px-8 lg:py-24">
            <div className="min-w-0">
              <p className={eyebrowClassName}>Masalah</p>
              <h2
                id="masalah-heading"
                className="mt-3 text-3xl leading-tight font-extrabold tracking-tight text-ink sm:text-4xl"
              >
                Beli sedikit,
                <br />
                harga tetap eceran.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted">
                Kebutuhan tiap kedai sering hanya 100–250 gelas. Jumlah itu
                belum mencapai tier harga grosir, padahal kebutuhan
                antar-UMKM sering sama persis.
              </p>
              <p className="mt-3 text-base leading-relaxed text-muted">
                BelanjaBareng AI mencocokkan kebutuhan yang spesifikasinya
                sama, menjumlahkannya, lalu membandingkan harga tier tiap
                supplier agar pesanan masuk ke harga yang lebih rendah—tanpa
                mengorbankan keputusan Anda.
              </p>
            </div>

            <div className="min-w-0">
              <div className="overflow-hidden rounded-2xl border border-line bg-canvas">
                <div className="border-b border-line bg-surface px-5 py-4">
                  <p className="text-sm font-bold text-ink">
                    Contoh: {scenarioTotalQuantity} {scenarioProduct.name}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    Spesifikasi sama ({scenarioProduct.size},{' '}
                    {scenarioProduct.material}, {scenarioProduct.unit}) dari 3
                    UMKM.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <caption className="sr-only">
                      Perbandingan harga beli sendiri dan belanja bareng untuk{' '}
                      {scenarioTotalQuantity} {scenarioProduct.name}
                    </caption>
                    <thead className="border-b border-line text-xs tracking-wider text-muted uppercase">
                      <tr>
                        <th scope="col" className="px-5 py-3 font-semibold">
                          UMKM
                        </th>
                        <th
                          scope="col"
                          className="px-3 py-3 text-right font-semibold"
                        >
                          Beli sendiri
                        </th>
                        <th
                          scope="col"
                          className="px-5 py-3 text-right font-semibold"
                        >
                          Belanja bareng
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {scenario.map((item) => (
                        <tr key={item.id}>
                          <th
                            scope="row"
                            className="px-5 py-3.5 text-left font-normal"
                          >
                            <span className="block font-semibold text-ink">
                              {item.name}
                            </span>
                            <span className="mt-0.5 block text-xs text-muted">
                              {item.quantity} {scenarioProduct.unit} · sendiri{' '}
                              {formatRupiah(item.ownUnitPrice)}/
                              {scenarioProduct.unit}
                            </span>
                          </th>
                          <td className="px-3 py-3.5 text-right whitespace-nowrap text-muted">
                            {formatRupiah(item.ownTotal)}
                          </td>
                          <td className="px-5 py-3.5 text-right font-bold whitespace-nowrap text-brand-dark">
                            {formatRupiah(item.quantity * scenarioUnitPrice)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-line bg-surface">
                      <tr>
                        <th
                          scope="row"
                          className="px-5 py-4 text-left text-sm font-bold text-ink"
                        >
                          Total {scenarioTotalQuantity} {scenarioProduct.unit}
                          <span className="mt-0.5 block text-xs font-normal text-muted">
                            Bareng: {scenarioTotalQuantity}{' '}
                            {scenarioProduct.unit} ×{' '}
                            {formatRupiah(scenarioUnitPrice)}
                          </span>
                        </th>
                        <td className="px-3 py-4 text-right text-sm font-semibold whitespace-nowrap text-ink">
                          {formatRupiah(scenarioOwnTotal)}
                        </td>
                        <td className="px-5 py-4 text-right text-base font-extrabold whitespace-nowrap text-brand-dark">
                          {formatRupiah(scenarioTotal)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 bg-brand-dark px-5 py-4 text-white">
                  <p className="text-sm font-medium text-green-100">
                    Selisih yang dihemat saat belanja bareng
                  </p>
                  <p className="text-xl font-extrabold tracking-tight">
                    {formatRupiah(scenarioSavings)}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-muted">
                Ilustrasi memakai data simulasi. Tier supplier:{' '}
                100–199 {scenarioProduct.unit} {formatRupiah(1000)}; 200–399{' '}
                {scenarioProduct.unit} {formatRupiah(900)}; 400–599{' '}
                {scenarioProduct.unit} {formatRupiah(800)}. Harga dihitung dari
                data supplier, bukan dikarang AI.
              </p>
            </div>
          </div>
        </section>

        {/* Cara kerja */}
        <section
          id="cara-kerja"
          aria-labelledby="cara-kerja-heading"
          className="scroll-mt-20 border-b border-line"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <div className="max-w-2xl">
              <p className={eyebrowClassName}>Cara kerja</p>
              <h2
                id="cara-kerja-heading"
                className="mt-3 text-3xl leading-tight font-extrabold tracking-tight text-ink sm:text-4xl"
              >
                Empat langkah dari kebutuhan ke pesanan kolektif.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted">
                Anda tetap memegang keputusan akhir. AI Agent hanya mencocokkan,
                menghitung, dan membandingkan berdasarkan data yang tercatat.
              </p>
            </div>

            <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => {
                const Icon = step.icon
                return (
                  <li
                    key={step.title}
                    className="border-t-2 border-brand-light pt-5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex size-9 items-center justify-center rounded-full bg-brand text-sm font-extrabold text-white">
                        {index + 1}
                      </span>
                      <Icon
                        className="size-5 text-brand"
                        aria-hidden="true"
                      />
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {step.description}
                    </p>
                  </li>
                )
              })}
            </ol>
          </div>
        </section>

        {/* Keunggulan */}
        <section
          id="keunggulan"
          aria-labelledby="keunggulan-heading"
          className="scroll-mt-20 border-b border-line bg-surface"
        >
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16 lg:px-8 lg:py-24">
            <div>
              <p className={eyebrowClassName}>Keunggulan</p>
              <h2
                id="keunggulan-heading"
                className="mt-3 text-3xl leading-tight font-extrabold tracking-tight text-ink sm:text-4xl"
              >
                Harga grosir tanpa kehilangan kendali.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted">
                Tiga hal yang membedakan BelanjaBareng AI dari sekadar grup chat
                pengadaan.
              </p>
            </div>

            <ul className="mt-10 divide-y divide-line border-t border-line lg:mt-0">
              {benefits.map((benefit) => {
                const Icon = benefit.icon
                return (
                  <li key={benefit.title} className="flex gap-4 py-6">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand-dark">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-ink sm:text-lg">
                        {benefit.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted sm:text-base">
                        {benefit.description}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>

        {/* AI Agent */}
        <section
          id="ai-agent"
          aria-labelledby="ai-agent-heading"
          className="scroll-mt-20 bg-brand-dark text-white"
        >
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-16 lg:px-8 lg:py-24">
            <div>
              <p className="text-xs font-bold tracking-[0.16em] text-brand-light uppercase">
                AI Procurement Agent
              </p>
              <h2
                id="ai-agent-heading"
                className="mt-3 text-3xl leading-tight font-extrabold tracking-tight text-white sm:text-4xl"
              >
                Agent yang menunjukkan cara kerjanya, bukan kotak chat hitam.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-green-100">
                Setiap langkah AI Agent tampil sebagai ringkasan tool calling:
                data apa yang dibaca, bagaimana kebutuhan dicocokkan, supplier
                mana yang termurah, dan draft apa yang dibuat.
              </p>
              <ul className="mt-6 space-y-3 text-sm leading-relaxed text-green-50">
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-brand-light"
                    aria-hidden="true"
                  />
                  Harga dan nama supplier hanya diambil dari tool data, bukan
                  dikarang model.
                </li>
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-brand-light"
                    aria-hidden="true"
                  />
                  Yang ditampilkan hanya ringkasan tindakan dan hasil tool—bukan
                  chain-of-thought internal AI.
                </li>
                <li className="flex items-start gap-2.5">
                  <Check
                    className="mt-0.5 size-4 shrink-0 text-brand-light"
                    aria-hidden="true"
                  />
                  Draft tetap berstatus Menunggu Persetujuan sampai semua
                  peserta memutuskan.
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

            <div className="overflow-hidden rounded-2xl border border-line bg-surface text-ink shadow-[0_24px_60px_-30px_rgba(0,0,0,0.55)]">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
                    <Bot className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink">Proses Agent</p>
                    <p className="text-xs text-muted">
                      {scenarioProduct.name} · {scenarioTotalQuantity}{' '}
                      {scenarioProduct.unit}
                    </p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs leading-none font-semibold whitespace-nowrap text-green-800">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                  Selesai
                </span>
              </div>

              <ol className="divide-y divide-line">
                {agentSteps.map((step) => (
                  <li key={step.tool} className="flex gap-3 px-5 py-3.5">
                    <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-700">
                      <CheckCircle2
                        className="size-4"
                        aria-hidden="true"
                      />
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
                <p className="text-xs text-muted">
                  Draft GO-2026-003 · {scenarioTotalQuantity}{' '}
                  {scenarioProduct.unit} × {formatRupiah(scenarioUnitPrice)}
                </p>
                <p className="text-base font-extrabold text-ink">
                  {formatRupiah(scenarioTotal)}
                  <span className="ml-1.5 text-xs font-medium text-muted">
                    · menunggu 3 persetujuan
                  </span>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section aria-labelledby="cta-heading">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="flex flex-col gap-8 rounded-2xl bg-brand px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:px-12">
              <div className="max-w-xl">
                <h2
                  id="cta-heading"
                  className="text-2xl leading-tight font-extrabold tracking-tight sm:text-3xl"
                >
                  Siap belanja bareng UMKM lain?
                </h2>
                <p className="mt-3 text-base leading-relaxed text-green-50">
                  Mulai dari satu kebutuhan. AI Agent akan mencari UMKM dengan
                  kebutuhan yang sama dan harga grosir yang tersedia dari data
                  supplier.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:flex-wrap">
                {currentAccount ? (
                  <Link
                    to="/app/dashboard"
                    className={lightButtonOnDarkClassName}
                  >
                    Buka Dashboard
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/register"
                      className={lightButtonOnDarkClassName}
                    >
                      Daftar UMKM
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                    <Link to="/login" className={outlineButtonOnDarkClassName}>
                      Masuk
                    </Link>
                  </>
                )}
              </div>
            </div>
            <p className="mt-4 text-center text-xs leading-relaxed text-muted">
              Mode demo Phase 2: akun, harga, supplier, dan status adalah data
              simulasi yang tersimpan di browser Anda.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.8fr)]">
            <div>
              <Brand to="/" />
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
            <p>© 2026 BelanjaBareng AI. Prototype MVP untuk UMKM.</p>
            <p>
              Seluruh harga, supplier, dan status pada demo adalah data
              simulasi.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
