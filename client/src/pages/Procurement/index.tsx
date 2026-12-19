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
import { StatusBadge } from '../../components/shared/StatusBadge'
import { Button } from '../../components/ui/Button'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { SelectField, TextareaField } from '../../components/ui/FormFields'
import { useApp } from '../../store/AppContext'
import type { AgentRunResult } from '../../types'
import { formatRupiah } from '../../utils/format'
import { matchesProductSpec } from '../../utils/pricing'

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
  const { products, suppliers, businesses, groupOrders, currentBusiness } =
    useApp()
  const product = products.find((item) => item.id === result.productId)
  const supplier = suppliers.find((item) => item.id === result.supplierId)
  const draftOrder = groupOrders.find(
    (order) => order.id === result.draftOrderId,
  )

  const quotes = result.quotes ?? []
  const items = result.items ?? []
  const unit = product?.unit ?? 'unit'
  const unitPrice = result.unitPrice ?? 0
  const totalAmount = result.totalAmount ?? 0
  const totalQuantity = result.totalQuantity ?? 0
  const bestQuote = quotes.find(
    (quote) => quote.supplierId === result.supplierId,
  )
  const businessName = (businessId: string) =>
    businesses.find((business) => business.id === businessId)?.name ?? 'UMKM'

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
            <StatusBadge status="pending_approval" />
          </div>
          <p className="mt-1 text-sm text-muted">{result.message}</p>
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <dl className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-line bg-canvas p-4">
            <dt className="text-xs text-muted">Produk cocok</dt>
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
              {bestQuote?.note ?? `Supplier: ${supplier?.name ?? 'terpilih'}`}
            </dd>
          </div>
        </dl>

        <div className="rounded-xl border border-brand-light bg-brand-light/45 p-4 sm:p-5">
          <p className="text-xs font-bold tracking-wider text-brand-dark uppercase">
            Draft pesanan
          </p>
          <p className="mt-1 text-lg font-extrabold tracking-tight text-ink">
            {draftOrder?.orderNumber ?? 'Draft group order'} ·{' '}
            {formatRupiah(totalAmount)}
          </p>
          <p className="mt-1 text-sm text-ink">
            {totalQuantity} {unit} × {formatRupiah(unitPrice)} ·{' '}
            {draftOrder?.approvals.length ?? items.length} peserta perlu
            menyetujui
          </p>
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            {result.draftOrderId && (
              <Link
                to={`/app/group-orders/${result.draftOrderId}`}
                className={buttonClassName('primary')}
              >
                Buka Group Order
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            )}
            {result.approvalId && (
              <Link
                to={`/app/approvals/${result.approvalId}`}
                className={buttonClassName('secondary')}
              >
                Periksa Persetujuan
              </Link>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="flex items-center gap-2 text-xs font-bold tracking-wider text-brand-dark uppercase">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Rekomendasi pembelian
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink">
            {draftOrder?.recommendation ??
              `${supplier?.name ?? 'Supplier terpilih'} menawarkan harga terendah untuk jumlah kebutuhan ini.`}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-bold text-ink">
            Perbandingan harga supplier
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
            Pembagian biaya peserta
          </h3>
          <ul className="mt-2.5 divide-y divide-line overflow-hidden rounded-xl border border-line">
            {items.map((item) => (
              <li
                key={item.businessId}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {businessName(item.businessId)}
                    {item.businessId === currentBusiness?.id && (
                      <span className="ml-2 inline-flex rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand-dark">
                        Anda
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
          Draft belum final. Semua peserta perlu menyetujui sebelum pesanan
          dapat difinalisasi.
        </p>
      </div>
    </section>
  )
}

function WarningResult({ result }: { result: AgentRunResult }) {
  const { products } = useApp()
  const product = products.find((item) => item.id === result.productId)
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
              Alternatif & ketersediaan tier supplier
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
  const { products, needs, businesses, currentBusiness, runAgent } = useApp()
  const [productId, setProductId] = useState(products[0]?.id ?? '')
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
    products.find((product) => product.id === productId) ?? null

  const matchingOpenNeeds = selectedProduct
    ? needs.filter(
        (need) =>
          need.status === 'open' &&
          matchesProductSpec(need, selectedProduct),
      )
    : []
  const matchingBusinessIds = new Set(
    matchingOpenNeeds.map((need) => need.businessId),
  )
  const openTotal = matchingOpenNeeds.reduce(
    (sum, need) => sum + need.quantity,
    0,
  )
  const ownHasOpenNeed = matchingOpenNeeds.some(
    (need) => need.businessId === currentBusiness?.id,
  )
  const businessName = (businessId: string) => {
    const name =
      businesses.find((business) => business.id === businessId)?.name ??
      'UMKM'
    return businessId === currentBusiness?.id ? `${name} (Anda)` : name
  }

  function handleRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (runState === 'running') return

    const product = products.find((item) => item.id === productId)
    if (!product) {
      setProductError('Pilih produk yang ingin dianalisis terlebih dahulu.')
      return
    }
    setProductError(undefined)

    timersRef.current.forEach((timer) => window.clearTimeout(timer))
    timersRef.current = []

    const runResult = runAgent({ productId: product.id, instruction })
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
        eyebrow="AI Procurement Agent"
        title="AI Procurement"
        description="Minta Agent mencocokkan kebutuhan aktif, membandingkan harga supplier, dan menyiapkan draft group order. Setiap langkah tool terlihat."
      />

      <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4 text-sm text-muted">
        <Info
          className="mt-0.5 size-4 shrink-0 text-brand"
          aria-hidden="true"
        />
        <p>
          <span className="font-semibold text-ink">
            Mode simulasi Phase 2.
          </span>{' '}
          Agent berjalan deterministik dengan data dummy di browser. Instruksi
          bebas belum diproses sebagai bahasa alami; integrasi Gemini menyusul
          di Phase 6. Harga dan rekomendasi tetap berasal dari data supplier.
        </p>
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
                Instruksi Agent
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                Pilih produk yang akan dianalisis, lalu jalankan Agent.
              </p>
            </div>
          </div>

          <SelectField
            id="agent-product"
            label="Produk yang dianalisis"
            options={products.map((product) => ({
              value: product.id,
              label: `${product.name} (${product.size}, ${product.material})`,
            }))}
            value={productId}
            disabled={runState === 'running'}
            hint="Agent mencari kebutuhan aktif semua UMKM yang cocok dengan spesifikasi produk ini."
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
                Kebutuhan aktif saat ini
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
                      {businessName(need.businessId)} — {need.quantity}{' '}
                      {selectedProduct.unit}
                    </li>
                  ))}
                </ul>
                {!ownHasOpenNeed && (
                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
                    UMKM Anda belum punya kebutuhan aktif untuk produk ini.{' '}
                    <Link
                      to={`/app/needs/new?product=${selectedProduct.id}`}
                      className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-4"
                    >
                      Ajukan kebutuhan dulu
                    </Link>{' '}
                    agar bisa ikut group order.
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="mt-2 text-sm text-muted">
                  Belum ada kebutuhan aktif yang cocok dengan{' '}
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
            label="Instruksi untuk Agent (opsional)"
            value={instruction}
            maxLength={300}
            rows={3}
            disabled={runState === 'running'}
            placeholder="Contoh: cari harga terbaik untuk kebutuhan gelas 16 oz."
            hint={`${instruction.length}/300 karakter. Di Phase 2, instruksi dicatat tetapi belum mengubah logika Agent.`}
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
                Agent sedang bekerja...
              </>
            ) : (
              <>
                <Sparkles className="size-4" aria-hidden="true" />
                Jalankan Agent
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
                    Agent siap bekerja
                  </h2>
                  <p className="mt-0.5 text-sm text-muted">
                    Jalankan Agent untuk melihat langkah tool calling dan hasil
                    analisisnya di sini.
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
                Yang ditampilkan hanya ringkasan tindakan dan hasil tiap tool,
                bukan chain-of-thought internal AI.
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
                      Proses Agent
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
