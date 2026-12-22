import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Info,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  XCircle,
} from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../../components/shared/PageHeader'
import { Button } from '../../components/ui/Button'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { SelectField, TextareaField } from '../../components/ui/FormFields'
import type { AgentRunResult } from '../../types/demo'
import { formatRupiah } from '../../utils/format'
import {
  DEMO_BUSINESS_ID,
  demoBusinessName,
  demoProducts,
  getDemoActiveNeeds,
  runDemoAgent,
} from './demoAgent'

const quickPrompts = [
  'Cari harga terbaik untuk kebutuhan aktif produk ini.',
  'Bandingkan supplier, lalu siapkan draft group order.',
  'Pilih supplier dengan harga termurah untuk jumlah terkumpul.',
]

const agentTools = [
  {
    tool: 'get_business_needs',
    description: 'Membaca kebutuhan aktif dari data UMKM.',
  },
  {
    tool: 'find_matching_products',
    description: 'Mencocokkan kategori, ukuran, bahan, dan satuan.',
  },
  {
    tool: 'calculate_group_order',
    description: 'Menjumlahkan kebutuhan kolektif per UMKM.',
  },
  {
    tool: 'compare_supplier_prices',
    description: 'Membandingkan harga tier dari semua supplier.',
  },
  {
    tool: 'create_order_draft',
    description: 'Menyimpan draft dengan status menunggu persetujuan.',
  },
]

function SuccessResult({ result }: { result: AgentRunResult }) {
  const product = demoProducts.find((item) => item.id === result.productId)
  const quotes = result.quotes ?? []
  const items = result.items ?? []
  const unit = product?.unit ?? 'unit'
  const unitPrice = result.unitPrice ?? 0
  const totalAmount = result.totalAmount ?? 0
  const totalQuantity = result.totalQuantity ?? 0
  const bestQuote = quotes.find(
    (quote) => quote.supplierId === result.supplierId,
  )
  const supplierName = bestQuote?.supplierName ?? 'Supplier terpilih'

  return (
    <section
      aria-labelledby="agent-result-heading"
      className="overflow-hidden rounded-xl border border-green-200 bg-surface"
    >
      <div className="flex items-start gap-3 border-b border-line px-5 py-4 sm:px-6">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700">
          <CheckCircle2 className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="agent-result-heading"
              className="text-base font-bold text-ink"
            >
              Hasil Analisis Agent
            </h2>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">
              Pratinjau · tidak disimpan
            </span>
          </div>
          <p className="mt-1 text-sm text-muted">{result.message}</p>
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <dl className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-line bg-canvas p-4">
            <dt className="text-xs text-muted">Produk cocok (demo)</dt>
            <dd className="mt-1 text-sm font-bold text-ink">
              {product?.name ?? 'Produk'}
            </dd>
            <dd className="mt-0.5 text-xs text-muted">
              {product
                ? `${product.size} · ${product.material} · ${product.unit}`
                : 'Spesifikasi katalog'}
            </dd>
          </div>
          <div className="rounded-lg border border-line bg-canvas p-4">
            <dt className="text-xs text-muted">Jumlah kebutuhan</dt>
            <dd className="mt-1 text-lg font-extrabold tracking-tight text-ink">
              {totalQuantity} {unit}
            </dd>
            <dd className="mt-0.5 text-xs text-muted">
              Dari {items.length} UMKM peserta
            </dd>
          </div>
          <div className="rounded-lg border border-line bg-canvas p-4">
            <dt className="text-xs text-muted">Harga per unit</dt>
            <dd className="mt-1 text-lg font-extrabold tracking-tight text-ink">
              {formatRupiah(unitPrice)}
            </dd>
            <dd className="mt-0.5 text-xs text-muted">
              {bestQuote?.note ?? `Supplier: ${supplierName}`}
            </dd>
          </div>
        </dl>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5">
          <p className="text-xs font-bold tracking-wider text-amber-900 uppercase">
            Pratinjau draft pesanan (simulasi)
          </p>
          <p className="mt-1 text-lg font-extrabold tracking-tight text-ink">
            {result.orderNumber ?? 'Draft group order'} ·{' '}
            {formatRupiah(totalAmount)}
          </p>
          <p className="mt-1 text-sm text-ink">
            {totalQuantity} {unit} × {formatRupiah(unitPrice)} · {items.length}{' '}
            peserta perlu menyetujui
          </p>
          <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-amber-950">
            <Info
              className="mt-0.5 size-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            Mode pratinjau tidak membuat draft atau persetujuan nyata di
            database. Integrasi Gemini API dan pembuatan draft group order nyata
            hadir pada Phase 6.
          </p>
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <Link to="/app/needs/new" className={buttonClassName('primary')}>
              Ajukan Kebutuhan Nyata
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to="/app/group-orders"
              className={buttonClassName('secondary')}
            >
              Lihat Group Buying
            </Link>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="flex items-center gap-2 text-xs font-bold tracking-wider text-brand-dark uppercase">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Rekomendasi pembelian (simulasi)
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink">
            {result.recommendation ??
              `${supplierName} menawarkan harga terendah untuk jumlah kebutuhan ini.`}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold text-ink">
            Perbandingan harga supplier (data demo)
          </h3>
          <div className="mt-2.5 overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[540px] text-left text-sm">
              <caption className="sr-only">
                Perbandingan harga supplier untuk {totalQuantity} {unit}
              </caption>
              <thead className="bg-canvas text-xs tracking-wider text-muted uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Supplier
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Tier untuk jumlah ini
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-semibold"
                  >
                    Harga/unit
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-semibold"
                  >
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {quotes.map((quote) => {
                  const isBest = quote.supplierId === result.supplierId
                  return (
                    <tr
                      key={quote.supplierId}
                      className={isBest ? 'bg-brand-light/45' : undefined}
                    >
                      <td className="px-4 py-3">
                        <span className="font-semibold text-ink">
                          {quote.supplierName}
                        </span>
                        {isBest && (
                          <span className="ml-2 inline-flex rounded-full border border-brand-light bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand-dark">
                            Termurah
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted">
                        {quote.unitPrice !== null &&
                        quote.minQuantity !== null &&
                        quote.maxQuantity !== null
                          ? `${quote.minQuantity}–${quote.maxQuantity} ${unit}`
                          : quote.note}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-ink">
                        {quote.unitPrice !== null
                          ? formatRupiah(quote.unitPrice)
                          : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-ink">
                        {quote.total !== null ? formatRupiah(quote.total) : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-ink">
            Pembagian biaya peserta (simulasi)
          </h3>
          <ul className="mt-2.5 divide-y divide-line overflow-hidden rounded-xl border border-line">
            {items.map((item) => (
              <li
                key={item.businessId}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {demoBusinessName(item.businessId)}
                    {item.businessId === DEMO_BUSINESS_ID && (
                      <span className="ml-2 inline-flex rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand-dark">
                        UMKM demo
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {item.quantity} {unit} × {formatRupiah(item.unitPrice)}
                  </p>
                </div>
                <p className="text-sm font-bold text-ink">
                  {formatRupiah(item.subtotal)}
                </p>
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 bg-canvas px-4 py-3">
              <p className="text-sm font-bold text-ink">Total pembelian</p>
              <p className="text-sm font-extrabold text-ink">
                {formatRupiah(totalAmount)}
              </p>
            </li>
          </ul>
        </div>

        <p className="flex items-start gap-2 text-xs text-muted">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-brand"
            aria-hidden="true"
          />
          Hasil ini hanya pratinjau dari data dummy di browser. Setelah draft
          nyata dibuat pada Phase 6, semua peserta perlu menyetujui sebelum
          pesanan dapat difinalisasi.
        </p>
      </div>
    </section>
  )
}

function WarningResult({ result }: { result: AgentRunResult }) {
  const product = demoProducts.find((item) => item.id === result.productId)
  const quotes = result.quotes ?? []
  const unit = product?.unit ?? 'unit'

  return (
    <section
      aria-labelledby="agent-warning-heading"
      className="overflow-hidden rounded-xl border border-amber-200 bg-surface"
    >
      <div className="flex items-start gap-3 border-b border-line px-5 py-4 sm:px-6">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-800">
          <TriangleAlert className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2
            id="agent-warning-heading"
            className="text-base font-bold text-ink"
          >
            Draft belum bisa dibuat
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink">
            {result.message}
          </p>
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {result.totalQuantity !== undefined && quotes.length > 0 && (
          <div>
            <h3 className="text-sm font-bold text-ink">
              Alternatif &amp; ketersediaan tier supplier (data demo)
            </h3>
            <p className="mt-0.5 text-sm text-muted">
              Agent tidak memaksakan pesanan. Berikut status harga tiap
              supplier untuk {result.totalQuantity} {unit}.
            </p>
            <div className="mt-2.5 overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[440px] text-left text-sm">
                <caption className="sr-only">
                  Ketersediaan tier supplier untuk {result.totalQuantity} {unit}
                </caption>
                <thead className="bg-canvas text-xs tracking-wider text-muted uppercase">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Supplier
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Tier tersedia
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Status untuk jumlah ini
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {quotes.map((quote) => (
                    <tr key={quote.supplierId}>
                      <td className="px-4 py-3 font-semibold text-ink">
                        {quote.supplierName}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted">
                        {quote.minQuantity !== null &&
                        quote.maxQuantity !== null
                          ? `${quote.minQuantity}–${quote.maxQuantity} ${unit}`
                          : 'Belum ada data'}
                      </td>
                      <td className="px-4 py-3 text-muted">{quote.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2.5">
          <Link
            to={
              product
                ? `/app/needs/new?product=${product.id}`
                : '/app/needs/new'
            }
            className={buttonClassName('primary')}
          >
            Ajukan Kebutuhan
          </Link>
          <Link to="/app/products" className={buttonClassName('secondary')}>
            Lihat Katalog Produk
          </Link>
        </div>
      </div>
    </section>
  )
}

export default function ProcurementPage() {
  const [productId, setProductId] = useState(demoProducts[0]?.id ?? '')
  const [instruction, setInstruction] = useState('')
  const [productError, setProductError] = useState<string | undefined>(
    undefined,
  )
  const [runState, setRunState] = useState<'idle' | 'running' | 'done'>('idle')
  const [result, setResult] = useState<AgentRunResult | null>(null)
  const [visibleSteps, setVisibleSteps] = useState(0)
  const timersRef = useRef<number[]>([])

  useEffect(
    () => () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer))
    },
    [],
  )

  const selectedProduct =
    demoProducts.find((product) => product.id === productId) ?? null

  const matchingOpenNeeds = selectedProduct
    ? getDemoActiveNeeds(selectedProduct.id)
    : []
  const matchingBusinessIds = new Set(
    matchingOpenNeeds.map((need) => need.businessId),
  )
  const openTotal = matchingOpenNeeds.reduce(
    (sum, need) => sum + need.quantity,
    0,
  )
  const ownHasOpenNeed = matchingOpenNeeds.some(
    (need) => need.businessId === DEMO_BUSINESS_ID,
  )

  function handleRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (runState === 'running') return

    const product = demoProducts.find((item) => item.id === productId)
    if (!product) {
      setProductError('Pilih produk yang ingin dianalisis terlebih dahulu.')
      return
    }
    setProductError(undefined)

    timersRef.current.forEach((timer) => window.clearTimeout(timer))
    timersRef.current = []

    const runResult = runDemoAgent(product.id)
    setResult(runResult)
    setVisibleSteps(0)
    setRunState('running')

    runResult.steps.forEach((_, index) => {
      const timer = window.setTimeout(() => {
        setVisibleSteps(index + 1)
        if (index === runResult.steps.length - 1) {
          setRunState('done')
        }
      }, (index + 1) * 450)
      timersRef.current.push(timer)
    })
  }

  const nextStep =
    result && runState === 'running' ? result.steps[visibleSteps] : undefined

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Pratinjau AI Procurement"
        title="AI Procurement"
        description="Pratinjau alur Agent mencocokkan kebutuhan aktif, membandingkan harga supplier, dan menyusun draft group order dari data demo. Integrasi Gemini dan draft nyata hadir pada Phase 6."
      />

      <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:p-5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
          <TriangleAlert className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-amber-950">
            Pratinjau terisolasi — data dummy, belum tersimpan
          </p>
          <p className="mt-1 text-sm leading-relaxed text-amber-900">
            Halaman ini masih berupa simulasi Phase 2 memakai data dummy di
            browser dan belum terhubung ke backend. Gemini API serta pembuatan
            draft group order nyata hadir pada Phase 6. Tidak ada kebutuhan,
            draft, atau persetujuan yang dibuat di database. Untuk data nyata,
            gunakan{' '}
            <Link
              to="/app/needs/new"
              className="font-semibold text-brand underline underline-offset-4"
            >
              Ajukan Kebutuhan
            </Link>
            ,{' '}
            <Link
              to="/app/group-orders"
              className="font-semibold text-brand underline underline-offset-4"
            >
              Group Buying
            </Link>
            , dan{' '}
            <Link
              to="/app/approvals"
              className="font-semibold text-brand underline underline-offset-4"
            >
              Persetujuan
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <form
          noValidate
          onSubmit={handleRun}
          className="min-w-0 space-y-5 rounded-xl border border-line bg-surface p-5 sm:p-6"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
              <Bot className="size-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                Instruksi Agent (simulasi)
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                Pilih produk demo yang akan dianalisis, lalu jalankan simulasi
                Agent.
              </p>
            </div>
          </div>

          <SelectField
            id="agent-product"
            label="Produk demo yang dianalisis"
            options={demoProducts.map((product) => ({
              value: product.id,
              label: `${product.name} (${product.size}, ${product.material})`,
            }))}
            value={productId}
            disabled={runState === 'running'}
            hint="Simulasi membaca data seed demo, bukan data kebutuhan di Supabase."
            onChange={(event) => {
              setProductId(event.target.value)
              if (productError) setProductError(undefined)
            }}
            error={productError}
            required
          />

          <div className="rounded-xl border border-line bg-canvas p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold tracking-wider text-muted uppercase">
                Kebutuhan aktif di data demo
              </p>
              {selectedProduct && (
                <span className="text-xs font-semibold text-brand-dark">
                  {matchingOpenNeeds.length} kebutuhan
                </span>
              )}
            </div>

            {!selectedProduct ? (
              <p className="mt-2 text-sm text-muted">
                Pilih produk untuk melihat kebutuhan aktif yang siap
                dicocokkan.
              </p>
            ) : matchingOpenNeeds.length > 0 ? (
              <>
                <p className="mt-2 text-sm font-bold text-ink">
                  {matchingBusinessIds.size} UMKM · total {openTotal}{' '}
                  {selectedProduct.unit}
                </p>
                <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto pr-1 text-sm text-muted">
                  {matchingOpenNeeds.map((need) => (
                    <li key={need.id}>
                      {need.businessName}
                      {need.businessId === DEMO_BUSINESS_ID
                        ? ' (UMKM demo)'
                        : ''}{' '}
                      — {need.quantity} {selectedProduct.unit}
                    </li>
                  ))}
                </ul>
                {!ownHasOpenNeed && (
                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
                    UMKM demo belum punya kebutuhan aktif untuk produk ini.{' '}
                    <Link
                      to={`/app/needs/new?product=${selectedProduct.id}`}
                      className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-4"
                    >
                      Ajukan kebutuhan dulu
                    </Link>{' '}
                    di akun nyata Anda agar bisa ikut group order.
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-muted">
                  Belum ada kebutuhan aktif demo yang cocok dengan{' '}
                  {selectedProduct.name}.
                </p>
                <Link
                  to={`/app/needs/new?product=${selectedProduct.id}`}
                  className={buttonClassName('secondary', 'mt-3')}
                >
                  Ajukan Kebutuhan Produk Ini
                </Link>
              </>
            )}
          </div>

          <TextareaField
            id="agent-instruction"
            label="Instruksi untuk Agent (opsional, belum diproses)"
            value={instruction}
            maxLength={300}
            rows={3}
            disabled={runState === 'running'}
            placeholder="Contoh: cari harga terbaik untuk kebutuhan gelas 16 oz."
            hint={`${instruction.length}/300 karakter. Pada pratinjau ini instruksi dicatat tetapi belum diproses; integrasi Gemini hadir pada Phase 6.`}
            onChange={(event) => setInstruction(event.target.value)}
          />

          <div>
            <p className="text-xs font-semibold text-muted">
              Contoh instruksi
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={runState === 'running'}
                  onClick={() => setInstruction(prompt)}
                  className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-3.5 text-left text-xs font-medium text-ink transition-colors hover:border-brand-accent/50 hover:bg-brand-light/50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={runState === 'running'}
          >
            {runState === 'running' ? (
              <>
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                Simulasi Agent berjalan...
              </>
            ) : (
              <>
                <Sparkles className="size-4" aria-hidden="true" />
                Jalankan Simulasi Agent
              </>
            )}
          </Button>
        </form>

        <div className="min-w-0 space-y-6">
          {result === null ? (
            <section
              aria-labelledby="agent-ready-heading"
              className="rounded-xl border border-line bg-surface p-5 sm:p-6"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
                  <Sparkles className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="agent-ready-heading"
                    className="text-base font-bold text-ink"
                  >
                    Simulasi Agent siap bekerja
                  </h2>
                  <p className="mt-0.5 text-sm text-muted">
                    Jalankan simulasi untuk melihat langkah tool calling dan
                    hasil analisis dari data dummy di browser.
                  </p>
                </div>
              </div>

              <ol className="mt-5 divide-y divide-line overflow-hidden rounded-xl border border-line">
                {agentTools.map((tool, index) => (
                  <li key={tool.tool} className="flex gap-3 px-4 py-3.5">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-light text-xs font-bold text-brand-dark">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <code className="font-mono text-xs font-semibold text-brand-dark">
                        {tool.tool}
                      </code>
                      <p className="mt-0.5 text-sm text-muted">
                        {tool.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <p className="mt-4 flex items-start gap-2 text-xs text-muted">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                Yang ditampilkan hanya ringkasan tindakan dan hasil tiap tool
                simulasi, bukan chain-of-thought internal AI. Tidak ada data
                yang ditulis ke database.
              </p>
            </section>
          ) : (
            <>
              <section
                aria-labelledby="agent-process-heading"
                className="overflow-hidden rounded-xl border border-line bg-surface"
              >
                <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
                  <div>
                    <h2
                      id="agent-process-heading"
                      className="text-base font-bold text-ink"
                    >
                      Proses Agent (simulasi)
                    </h2>
                    <p className="mt-0.5 text-sm text-muted">
                      Ringkasan tool calling dan status tiap langkah.
                    </p>
                  </div>
                  {runState === 'running' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-amber-800">
                      <LoaderCircle
                        className="size-3.5 animate-spin"
                        aria-hidden="true"
                      />
                      Berjalan
                    </span>
                  ) : result.kind === 'success' ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-green-800">
                      <CheckCircle2
                        className="size-3.5"
                        aria-hidden="true"
                      />
                      Selesai
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-amber-800">
                      <TriangleAlert
                        className="size-3.5"
                        aria-hidden="true"
                      />
                      Perlu tindakan
                    </span>
                  )}
                </div>

                {runState === 'running' && (
                  <div
                    role="progressbar"
                    aria-label="Kemajuan proses Agent"
                    aria-valuemin={0}
                    aria-valuemax={result.steps.length}
                    aria-valuenow={visibleSteps}
                    className="h-1.5 w-full bg-canvas"
                  >
                    <div
                      className="h-full bg-brand-accent transition-all duration-300"
                      style={{
                        width: `${(visibleSteps / result.steps.length) * 100}%`,
                      }}
                    />
                  </div>
                )}

                <ol aria-live="polite" className="divide-y divide-line">
                  {result.steps.slice(0, visibleSteps).map((step) => (
                    <li
                      key={step.tool}
                      className="enter-rise flex gap-3 px-5 py-4 sm:px-6"
                    >
                      <span
                        className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${
                          step.status === 'done'
                            ? 'bg-green-50 text-green-700'
                            : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {step.status === 'done' ? (
                          <CheckCircle2
                            className="size-4"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle className="size-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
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

                  {runState === 'running' && nextStep && (
                    <li className="flex gap-3 px-5 py-4 sm:px-6">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand-dark">
                        <LoaderCircle
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-ink">
                            {nextStep.label}
                          </p>
                          <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-muted">
                            {nextStep.tool}
                          </code>
                        </div>
                        <p className="mt-1 text-sm text-muted">
                          Menjalankan tool...
                        </p>
                      </div>
                    </li>
                  )}
                </ol>

                {runState === 'running' && (
                  <p className="border-t border-line px-5 py-3 text-xs text-muted sm:px-6">
                    Hasil lengkap muncul setelah langkah terakhir selesai.
                  </p>
                )}
              </section>

              {runState === 'done' &&
                (result.kind === 'success' ? (
                  <SuccessResult result={result} />
                ) : (
                  <WarningResult result={result} />
                ))}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
