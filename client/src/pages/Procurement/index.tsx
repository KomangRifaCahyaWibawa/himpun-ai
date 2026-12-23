import {
  ArrowRight,
  Bot,
  CheckCircle2,
  CircleAlert,
  Info,
  LoaderCircle,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  XCircle,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../../components/shared/PageHeader'
import { Button } from '../../components/ui/Button'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { SelectField, TextareaField } from '../../components/ui/FormFields'
import type {
  AgentExcludedNeed,
  AgentParticipant,
  AgentRunResponse,
  AgentStep,
  AgentSupplierComparison,
  Product,
} from '../../types'
import { formatRupiah } from '../../utils/format'
import { listProducts } from '../../services/products'
import { runAgent, getErrorMessage } from '../../services/agent'

const quickPrompts = [
  'Cari harga terbaik untuk kebutuhan aktif produk ini, lalu jelaskan pilihannya.',
  'Bandingkan supplier, lalu siapkan draft group order untuk produk ini.',
  'Pilih supplier dengan harga termurah untuk jumlah kebutuhan terkumpul dan buat draft.',
]

const agentTools = [
  {
    tool: 'get_business_needs',
    description: 'Membaca kebutuhan aktif UMKM dari database sesuai filter.',
  },
  {
    tool: 'find_matching_products',
    description: 'Mencocokkan kategori, ukuran, bahan, dan satuan secara deterministik.',
  },
  {
    tool: 'compare_supplier_prices',
    description: 'Membandingkan tier harga semua supplier untuk total quantity.',
  },
  {
    tool: 'calculate_group_order',
    description: 'Menghitung kebutuhan kolektif, alokasi biaya, dan estimasi penghematan.',
  },
  {
    tool: 'create_order_draft',
    description: 'Menyimpan draft dengan status pending_approval; tidak memfinalisasi.',
  },
]

const approvalStatusLabels: Record<string, string> = {
  pending: 'Menunggu',
  approved: 'Disetujui',
  rejected: 'Ditolak',
}

const excludedReasonLabels: Record<AgentExcludedNeed['reason'], string> = {
  not_open: 'Status bukan open',
  product_mismatch: 'Produk berbeda',
  incompatible: 'Spesifikasi tidak cocok',
  uncertain: 'Spesifikasi belum lengkap',
}

function approvalStatusLabel(status: string): string {
  return approvalStatusLabels[status] ?? status
}

function StatusBadge({
  status,
  label,
}: {
  status: 'success' | 'warning'
  label: string
}) {
  const isSuccess = status === 'success'
  const Icon = isSuccess ? CheckCircle2 : TriangleAlert
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
        isSuccess
          ? 'border-green-200 bg-green-50 text-green-800'
          : 'border-amber-200 bg-amber-50 text-amber-800'
      }`}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  )
}

function ToolSteps({ steps }: { steps: AgentStep[] }) {
  if (!steps.length) return null

  return (
    <div>
      <h3 className="text-sm font-bold text-ink">Aktivitas Tool Agent</h3>
      <p className="mt-0.5 text-xs text-muted">
        Ringkasan langkah nyata yang dijalankan backend, bukan proses berpikir internal model.
      </p>
      <ol className="mt-2.5 divide-y divide-line overflow-hidden rounded-xl border border-line">
        {steps.map((step, index) => (
          <li
            key={`${step.tool}-${index}`}
            className="flex gap-3 px-4 py-3.5"
          >
            <span
              className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full ${
                step.status === 'done'
                  ? 'bg-green-50 text-green-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {step.status === 'done' ? (
                <CheckCircle2 className="size-4" aria-hidden="true" />
              ) : (
                <XCircle className="size-4" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-ink">{step.label}</p>
                <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-muted">
                  {step.tool}
                </code>
                {step.status === 'failed' && (
                  <span className="text-[11px] font-semibold text-red-700">
                    Gagal{step.error ? `: ${step.error}` : ''}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {step.summary}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

function SupplierComparisonTable({
  comparison,
  unit,
}: {
  comparison: AgentSupplierComparison
  unit: string
}) {
  const quotes = comparison.quotes ?? []
  if (!quotes.length) return null

  const tableUnit = comparison.productUnit || unit
  const best = comparison.best

  return (
    <div>
      <h3 className="text-sm font-bold text-ink">Perbandingan Harga Supplier</h3>
      <p className="mt-0.5 text-xs text-muted">
        Jumlah acuan {comparison.totalQuantity} {tableUnit}. Harga berasal dari tier supplier di database.
      </p>
      <div className="mt-2.5 overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[560px] text-left text-sm">
          <caption className="sr-only">
            Perbandingan harga supplier untuk {comparison.totalQuantity} {tableUnit}
          </caption>
          <thead className="bg-canvas text-xs tracking-wider text-muted uppercase">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Supplier</th>
              <th scope="col" className="px-4 py-3 font-semibold">Tier untuk jumlah ini</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Harga/unit</th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">Total</th>
              <th scope="col" className="px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {quotes.map((quote) => (
              <tr
                key={quote.supplierId}
                className={quote.isBest ? 'bg-brand-light/45' : undefined}
              >
                <td className="px-4 py-3">
                  <span className="font-semibold text-ink">{quote.supplierName}</span>
                  {quote.isBest && (
                    <span className="ml-2 inline-flex rounded-full border border-brand-light bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand-dark">
                      Termurah
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-muted">
                  {quote.minQuantity !== null && quote.maxQuantity !== null
                    ? `${quote.minQuantity}–${quote.maxQuantity} ${tableUnit}`
                    : 'Belum ada data'}
                </td>
                <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-ink">
                  {quote.unitPrice !== null ? formatRupiah(quote.unitPrice) : '—'}
                </td>
                <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-ink">
                  {quote.total !== null ? formatRupiah(quote.total) : '—'}
                </td>
                <td className="px-4 py-3">
                  {quote.applicable ? (
                    <span className="inline-flex rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-green-700">
                      Tersedia
                    </span>
                  ) : (
                    <span className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                      {quote.note}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {comparison.status === 'available' && best && (
        <p className="mt-2 text-xs text-muted">
          Supplier terbaik: <strong>{best.supplierName ?? 'Supplier terpilih'}</strong> pada tier {best.minQuantity}–{best.maxQuantity} {tableUnit}.
        </p>
      )}
    </div>
  )
}

function SavingsPanel({ result }: { result: AgentRunResponse }) {
  const calculation = result.calculation
  if (!calculation) return null
  const { savings } = calculation
  const unit = calculation.productUnit

  return (
    <div>
      <h3 className="text-sm font-bold text-ink">Perbandingan Beli Bersama vs Individu</h3>
      <p className="mt-0.5 text-sm text-muted">{savings.note}</p>
      <dl className="mt-2.5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-line bg-canvas p-4">
          <dt className="text-xs text-muted">Estimasi beli individu</dt>
          <dd className="mt-1 text-base font-extrabold tracking-tight text-ink">
            {savings.individualTotal !== null ? formatRupiah(savings.individualTotal) : 'Belum lengkap'}
          </dd>
          <dd className="mt-0.5 text-xs text-muted">Tier harga masing-masing UMKM</dd>
        </div>
        <div className="rounded-lg border border-line bg-canvas p-4">
          <dt className="text-xs text-muted">Harga beli bersama</dt>
          <dd className="mt-1 text-base font-extrabold tracking-tight text-ink">
            {formatRupiah(savings.groupTotal)}
          </dd>
          <dd className="mt-0.5 text-xs text-muted">
            {calculation.totalQuantity} {unit} × {formatRupiah(calculation.pricing.unitPrice)}
          </dd>
        </div>
        <div
          className={`rounded-lg border p-4 ${
            savings.savings !== null && savings.savings > 0
              ? 'border-green-200 bg-green-50/60'
              : 'border-line bg-canvas'
          }`}
        >
          <dt className="text-xs text-muted">Estimasi penghematan</dt>
          <dd className="mt-1 text-base font-extrabold tracking-tight text-ink">
            {savings.savings !== null ? formatRupiah(savings.savings) : 'Belum dapat dihitung'}
          </dd>
          <dd className="mt-0.5 text-xs text-muted">Dibanding beli sendiri-sendiri</dd>
        </div>
      </dl>

      {savings.participants.length > 0 && (
        <ul className="mt-2.5 divide-y divide-line overflow-hidden rounded-xl border border-line">
          {savings.participants.map((participant) => (
            <li
              key={participant.businessId}
              className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-semibold text-ink">{participant.businessName}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {participant.quantity} {unit}
                  {participant.unitPrice !== null
                    ? ` × ${formatRupiah(participant.unitPrice)}`
                    : ''}
                  {' · '}
                  {participant.note}
                </p>
              </div>
              <p className="text-sm font-bold text-ink">
                {participant.total !== null
                  ? formatRupiah(participant.total)
                  : participant.status === 'below_minimum'
                    ? 'Di bawah minimum'
                    : participant.status === 'above_maximum'
                      ? 'Hubungi supplier'
                      : 'Tidak tersedia'}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ExcludedNeeds({ excluded }: { excluded: AgentExcludedNeed[] }) {
  if (!excluded.length) return null

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4">
      <p className="text-sm font-bold text-amber-950">Kebutuhan yang Dikecualikan</p>
      <p className="mt-0.5 text-xs text-amber-900">
        Kebutuhan berikut tidak dimasukkan karena belum memenuhi syarat pencocokan atau validasi.
      </p>
      <ul className="mt-2.5 space-y-2">
        {excluded.map((need) => (
          <li
            key={need.needId}
            className="rounded-lg border border-amber-200 bg-surface px-3 py-2 text-sm"
          >
            <p className="font-semibold text-ink">
              {need.businessName} · jumlah {need.quantity}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-amber-900">
              {excludedReasonLabels[need.reason] ?? need.reason} — {need.note}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

function AllocationList({
  participants,
  totalAmount,
  unit,
}: {
  participants: AgentParticipant[]
  totalAmount: number
  unit: string
}) {
  if (!participants.length) return null

  return (
    <div>
      <h3 className="text-sm font-bold text-ink">Pembagian Biaya Peserta</h3>
      <ul className="mt-2.5 divide-y divide-line overflow-hidden rounded-xl border border-line">
        {participants.map((item) => (
          <li
            key={item.businessId}
            className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="text-sm font-semibold text-ink">{item.businessName}</p>
              <p className="mt-0.5 text-xs text-muted">
                {item.quantity} {unit} × {formatRupiah(item.unitPrice)}
              </p>
            </div>
            <p className="text-sm font-bold text-ink">{formatRupiah(item.subtotal)}</p>
          </li>
        ))}
        <li className="flex items-center justify-between gap-3 bg-canvas px-4 py-3">
          <p className="text-sm font-bold text-ink">Total pembelian</p>
          <p className="text-sm font-extrabold text-ink">{formatRupiah(totalAmount)}</p>
        </li>
      </ul>
    </div>
  )
}

function SuccessResult({ result }: { result: AgentRunResponse }) {
  const product = result.product
  const comparison = result.supplierComparison ?? result.calculation?.supplierComparison
  const calculation = result.calculation
  const draft = result.draft
  const unit = product?.unit ?? calculation?.productUnit ?? draft?.productUnit ?? 'unit'
  const productName =
    product?.name ?? calculation?.productName ?? draft?.productName ?? 'Produk'
  const category = product?.category ?? calculation?.productCategory ?? null
  const size = product?.size ?? calculation?.productSize ?? null
  const material = product?.material ?? calculation?.productMaterial ?? null
  const specLine = [category, size, material, unit]
    .filter((part): part is string => Boolean(part))
    .join(' · ') || '-'
  const quotes = comparison?.quotes ?? []
  const bestQuote = quotes.find((quote) => quote.isBest)
  const best = comparison?.best ?? null
  const supplierName =
    best?.supplierName ??
    bestQuote?.supplierName ??
    draft?.supplierName ??
    calculation?.pricing.supplierName ??
    'Supplier terpilih'
  const unitPrice =
    calculation?.pricing.unitPrice ??
    draft?.items[0]?.unitPrice ??
    best?.unitPrice ??
    bestQuote?.unitPrice ??
    0
  const totalQuantity = draft?.totalQuantity ?? calculation?.totalQuantity ?? 0
  const totalAmount =
    draft?.totalAmount ??
    calculation?.pricing.totalAmount ??
    totalQuantity * unitPrice
  const participants = calculation?.participants ?? draft?.items ?? []
  const tierNote = best
    ? `Tier ${best.minQuantity}–${best.maxQuantity} ${unit}`
    : bestQuote?.note ?? null
  const recommendation =
    calculation?.pricing.recommendation ??
    draft?.recommendation ??
    result.message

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
            <h2 id="agent-result-heading" className="text-base font-bold text-ink">
              Hasil Analisis Agent
            </h2>
            <StatusBadge status="success" label="Selesai" />
          </div>
          <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-muted">
            {result.message}
          </p>
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <dl className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-line bg-canvas p-4">
            <dt className="text-xs text-muted">Produk yang dipilih</dt>
            <dd className="mt-1 text-sm font-bold text-ink">{productName}</dd>
            <dd className="mt-0.5 text-xs text-muted">{specLine}</dd>
          </div>
          <div className="rounded-lg border border-line bg-canvas p-4">
            <dt className="text-xs text-muted">Jumlah kebutuhan</dt>
            <dd className="mt-1 text-lg font-extrabold tracking-tight text-ink">
              {totalQuantity} {unit}
            </dd>
            <dd className="mt-0.5 text-xs text-muted">Dari {participants.length} UMKM peserta</dd>
          </div>
          <div className="rounded-lg border border-line bg-canvas p-4">
            <dt className="text-xs text-muted">Harga per unit</dt>
            <dd className="mt-1 text-lg font-extrabold tracking-tight text-ink">
              {formatRupiah(unitPrice)}
            </dd>
            <dd className="mt-0.5 text-xs text-muted">
              {supplierName}
              {tierNote ? ` · ${tierNote}` : ''}
            </dd>
          </div>
        </dl>

        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5">
          <p className="text-xs font-bold tracking-wider text-amber-900 uppercase">
            Ringkasan Draft Pesanan
          </p>
          {draft ? (
            <>
              <p className="mt-1 text-lg font-extrabold tracking-tight text-ink">
                {draft.orderNumber} · {formatRupiah(totalAmount)}
              </p>
              <p className="mt-1 text-sm text-ink">
                {draft.totalQuantity} {unit} × {formatRupiah(unitPrice)} · Supplier {supplierName} · {draft.approvals.length} UMKM perlu menyetujui
              </p>
              <p className="mt-1 text-xs font-semibold text-amber-900">
                Status draft: {draft.status}
                {draft.status === 'pending_approval' ? ' (menunggu persetujuan)' : ''}
              </p>
              {draft.approvals.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {draft.approvals.map((approval) => (
                    <li
                      key={approval.businessId}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-surface px-2.5 py-1 text-xs font-medium text-ink"
                    >
                      <span>{approval.businessName}</span>
                      <span className="text-amber-800">{approvalStatusLabel(approval.status)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-amber-950">
                <Info className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
                Draft ini berstatus <strong>menunggu persetujuan</strong>. Semua peserta harus menyetujui sebelum pesanan dapat difinalisasi di halaman Persetujuan.
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-amber-950">
              Draft belum tersedia pada respons ini.
            </p>
          )}
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            {draft ? (
              <Link to={`/app/group-orders/${draft.groupOrderId}`} className={buttonClassName('primary')}>
                Lihat Draft Pesanan
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link to="/app/group-orders" className={buttonClassName('primary')}>
                Lihat Group Buying
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            )}
            <Link to="/app/needs/new" className={buttonClassName('secondary')}>
              Ajukan Kebutuhan Baru
            </Link>
            <Link to="/app/approvals" className={buttonClassName('secondary')}>
              Kelola Persetujuan
            </Link>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-surface p-4">
          <p className="flex items-center gap-2 text-xs font-bold tracking-wider text-brand-dark uppercase">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Rekomendasi Pembelian
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink">{recommendation}</p>
        </div>

        <ToolSteps steps={result.steps} />

        {calculation && calculation.excludedNeeds.length > 0 && (
          <ExcludedNeeds excluded={calculation.excludedNeeds} />
        )}

        <SavingsPanel result={result} />

        {comparison && <SupplierComparisonTable comparison={comparison} unit={unit} />}

        <AllocationList
          participants={participants}
          totalAmount={totalAmount}
          unit={unit}
        />

        {draft && (
          <p className="flex items-start gap-2 text-xs text-muted">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
            Draft telah disimpan ke database dengan status <strong>pending_approval</strong>. Setiap UMKM peserta dapat meninjau dan memberikan persetujuan; pesanan tidak dapat difinalisasi sebelum semua peserta menyetujui.
          </p>
        )}
      </div>
    </section>
  )
}

function WarningResult({ result }: { result: AgentRunResponse }) {
  const product = result.product
  const calculation = result.calculation
  const comparison = result.supplierComparison ?? calculation?.supplierComparison
  const unit =
    product?.unit ??
    comparison?.productUnit ??
    calculation?.productUnit ??
    'unit'
  const totalQuantity = comparison?.totalQuantity ?? calculation?.totalQuantity ?? 0
  const quotes = comparison?.quotes ?? []
  const productName = product?.name ?? calculation?.productName ?? null
  const specLine = product
    ? [product.category, product.size, product.material, product.unit]
        .filter((part): part is string => Boolean(part))
        .join(' · ')
    : calculation
      ? [
          calculation.productCategory,
          calculation.productSize,
          calculation.productMaterial,
          calculation.productUnit,
        ]
          .filter((part): part is string => Boolean(part))
          .join(' · ')
      : ''
  const showStatusMessage =
    comparison !== undefined &&
    comparison.status !== 'available' &&
    !result.message.includes(comparison.message)
  const isAboveMaximum = comparison?.status === 'above_maximum'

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
          <div className="flex flex-wrap items-center gap-2">
            <h2 id="agent-warning-heading" className="text-base font-bold text-ink">
              Draft Belum Bisa Dibuat
            </h2>
            <StatusBadge status="warning" label="Perlu Perhatian" />
          </div>
          <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-ink">
            {result.message}
          </p>
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {(productName !== null || totalQuantity > 0) && (
          <dl className="grid gap-3 sm:grid-cols-2">
            {productName !== null && (
              <div className="rounded-lg border border-line bg-canvas p-4">
                <dt className="text-xs text-muted">Produk target</dt>
                <dd className="mt-1 text-sm font-bold text-ink">{productName}</dd>
                {specLine && <dd className="mt-0.5 text-xs text-muted">{specLine}</dd>}
              </div>
            )}
            {totalQuantity > 0 && (
              <div className="rounded-lg border border-line bg-canvas p-4">
                <dt className="text-xs text-muted">Jumlah terhitung</dt>
                <dd className="mt-1 text-lg font-extrabold tracking-tight text-ink">
                  {totalQuantity} {unit}
                </dd>
                <dd className="mt-0.5 text-xs text-muted">Tidak ada draft yang dibuat</dd>
              </div>
            )}
          </dl>
        )}

        {showStatusMessage && comparison && (
          <div
            className={`rounded-lg border p-4 ${
              isAboveMaximum
                ? 'border-red-200 bg-red-50'
                : 'border-amber-200 bg-amber-50'
            }`}
          >
            <p
              className={`flex items-start gap-2 text-sm leading-relaxed ${
                isAboveMaximum ? 'text-red-900' : 'text-amber-950'
              }`}
            >
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{comparison.message}</span>
            </p>
          </div>
        )}

        {calculation && (
          <div className="rounded-lg border border-line bg-surface p-4">
            <p className="flex items-center gap-2 text-xs font-bold tracking-wider text-brand-dark uppercase">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Hasil Perhitungan Backend
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink">
              {calculation.pricing.recommendation}
            </p>
          </div>
        )}

        <ToolSteps steps={result.steps} />

        {calculation && calculation.excludedNeeds.length > 0 && (
          <ExcludedNeeds excluded={calculation.excludedNeeds} />
        )}

        {calculation && <SavingsPanel result={result} />}

        {comparison && quotes.length > 0 && (
          <SupplierComparisonTable comparison={comparison} unit={unit} />
        )}

        {calculation && (
          <AllocationList
            participants={calculation.participants}
            totalAmount={calculation.pricing.totalAmount}
            unit={unit}
          />
        )}

        <div className="flex flex-wrap gap-2.5">
          <Link
            to={product ? `/app/needs/new?product=${product.id}` : '/app/needs/new'}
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

function ErrorResult({
  message,
  onRetry,
  retryLabel = 'Coba Lagi',
}: {
  message: string
  onRetry?: () => void
  retryLabel?: string
}) {
  return (
    <section
      aria-labelledby="agent-error-heading"
      className="overflow-hidden rounded-xl border border-red-200 bg-surface"
    >
      <div className="flex items-start gap-3 border-b border-line px-5 py-4 sm:px-6">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-800">
          <XCircle className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 id="agent-error-heading" className="text-base font-bold text-ink">
            Terjadi Kesalahan
          </h2>
          <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-ink">
            {message}
          </p>
        </div>
      </div>
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap gap-2.5">
          {onRetry && (
            <Button type="button" onClick={onRetry}>
              <Sparkles className="size-4" aria-hidden="true" />
              {retryLabel}
            </Button>
          )}
          <Link to="/app/needs/new" className={buttonClassName('secondary')}>
            Ajukan Kebutuhan Manual
          </Link>
        </div>
      </div>
    </section>
  )
}

export default function ProcurementPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [productId, setProductId] = useState('')
  const [instruction, setInstruction] = useState('')
  const [productError, setProductError] = useState<string | undefined>(undefined)
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalogAttempt, setCatalogAttempt] = useState(0)
  const [runState, setRunState] = useState<'idle' | 'running' | 'done'>('idle')
  const [result, setResult] = useState<AgentRunResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    listProducts()
      .then((data) => {
        if (!mounted) return
        setProducts(data)
        setProductId((current) =>
          data.some((product) => product.id === current)
            ? current
            : (data[0]?.id ?? ''),
        )
      })
      .catch((error: unknown) => {
        if (mounted) {
          setCatalogError(getErrorMessage(error, 'Gagal memuat katalog produk.'))
        }
      })
      .finally(() => {
        if (mounted) setCatalogLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [catalogAttempt])

  const selectedProduct = products.find((product) => product.id === productId) ?? null

  function retryCatalog() {
    setCatalogLoading(true)
    setCatalogError(null)
    setCatalogAttempt((attempt) => attempt + 1)
  }

  async function runInstruction() {
    if (runState === 'running') return

    if (!productId || !selectedProduct) {
      setProductError('Pilih produk yang ingin dianalisis terlebih dahulu.')
      return
    }
    const trimmedInstruction = instruction.trim()
    if (!trimmedInstruction) {
      setErrorMessage('Masukkan instruksi untuk Agent.')
      return
    }

    setProductError(undefined)
    setErrorMessage(null)
    const productContext = `\n\nKonteks produk target yang dipilih di UI: "${selectedProduct.name}" (product_id: ${selectedProduct.id}; kategori: ${selectedProduct.category}; ukuran: ${selectedProduct.size ?? '-'}; bahan: ${selectedProduct.material ?? '-'}; satuan: ${selectedProduct.unit}). Fokuskan analisis kebutuhan aktif pada produk target ini; jika tidak ada kebutuhan yang cocok, jelaskan.`
    setResult(null)
    setRunState('running')

    try {
      const response = await runAgent({
        instruction: `${trimmedInstruction}${productContext}`,
      })
      setResult(response)
      setRunState('done')
    } catch (error) {
      setErrorMessage(getErrorMessage(error))
      setResult(null)
      setRunState('idle')
    }
  }

  function handleRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void runInstruction()
  }

  const canRetryRun =
    !catalogLoading &&
    productId !== '' &&
    selectedProduct !== null &&
    instruction.trim() !== ''

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Procurement"
        title="AI Procurement Agent"
        description="Gabungkan kebutuhan pembelian UMKM, bandingkan harga supplier, dan buat draft group order dengan bantuan AI. Semua perhitungan divalidasi di backend; Agent hanya membuat draft yang menunggu persetujuan manusia."
      />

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
              <h2 className="text-base font-bold text-ink">Instruksi Agent</h2>
              <p className="mt-0.5 text-sm text-muted">
                Pilih produk target, lalu tuliskan permintaan Anda. Agent akan mengambil kebutuhan aktif, mencocokkan spesifikasi, membandingkan harga, dan menyusun draft.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <SelectField
              id="agent-product"
              label="Produk target"
              options={products.map((product) => ({
                value: product.id,
                label: `${product.name} (${product.size ?? '-'}, ${product.material ?? '-'})`,
              }))}
              placeholder={
                catalogLoading
                  ? 'Memuat katalog produk...'
                  : products.length === 0
                    ? 'Belum ada produk'
                    : undefined
              }
              value={productId}
              disabled={
                runState === 'running' || catalogLoading || products.length === 0
              }
              hint="Agent akan mencari kebutuhan aktif yang cocok dengan spesifikasi produk ini."
              onChange={(event) => {
                setProductId(event.target.value)
                if (productError) setProductError(undefined)
              }}
              error={productError}
              required
            />

            {catalogError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 p-3">
                <p className="flex items-start gap-2 text-sm leading-relaxed text-red-900">
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{catalogError}</span>
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={retryCatalog}
                  disabled={catalogLoading}
                >
                  Muat Ulang Katalog
                </Button>
              </div>
            )}

            {!catalogLoading && !catalogError && products.length === 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                <p className="flex items-start gap-2 text-sm leading-relaxed text-amber-950">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  Belum ada produk di katalog. Agent belum dapat mencocokkan kebutuhan tanpa data produk.
                </p>
              </div>
            )}
          </div>

          {selectedProduct && (
            <div className="rounded-xl border border-line bg-canvas p-4">
              <p className="text-xs font-bold tracking-wider text-muted uppercase">Spesifikasi Produk</p>
              <dl className="mt-2 grid gap-1.5 text-sm sm:grid-cols-2">
                <dt className="text-muted">Kategori</dt>
                <dd className="font-semibold text-ink">{selectedProduct.category}</dd>
                <dt className="text-muted">Ukuran</dt>
                <dd className="font-semibold text-ink">{selectedProduct.size ?? '-'}</dd>
                <dt className="text-muted">Bahan</dt>
                <dd className="font-semibold text-ink">{selectedProduct.material ?? '-'}</dd>
                <dt className="text-muted">Satuan</dt>
                <dd className="font-semibold text-ink">{selectedProduct.unit}</dd>
              </dl>
            </div>
          )}

          <TextareaField
            id="agent-instruction"
            label="Instruksi untuk Agent"
            value={instruction}
            maxLength={500}
            rows={4}
            disabled={runState === 'running'}
            placeholder="Contoh: carikan harga terbaik untuk kebutuhan aktif produk ini, lalu buat draft group order."
            hint={`${instruction.length}/500 karakter. Produk target dan spesifikasinya otomatis disertakan sebagai konteks untuk Agent.`}
            onChange={(event) => setInstruction(event.target.value)}
          />

          <div>
            <p className="text-xs font-semibold text-muted">Contoh instruksi</p>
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

          {errorMessage && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3">
              <p className="flex items-start gap-2 text-sm leading-relaxed text-red-900">
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </p>
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={
              runState === 'running' || catalogLoading || products.length === 0
            }
          >
            {runState === 'running' ? (
              <>
                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                Agent Sedang Berjalan...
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
          {runState === 'running' ? (
            <section
              aria-labelledby="agent-loading-heading"
              className="overflow-hidden rounded-xl border border-line bg-surface p-5 sm:p-6"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
                  <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="agent-loading-heading" className="text-base font-bold text-ink">
                    Agent Sedang Memproses Permintaan
                  </h2>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted" role="status" aria-live="polite">
                    Gemini sedang menganalisis instruksi dan memanggil tools backend secara berurutan. Hasil lengkap muncul setelah proses selesai.
                  </p>
                </div>
              </div>
              <div className="mt-5 space-y-2.5" aria-hidden="true">
                <div className="h-3 w-2/3 animate-pulse rounded-full bg-canvas" />
                <div className="h-3 w-full animate-pulse rounded-full bg-canvas" />
                <div className="h-3 w-4/5 animate-pulse rounded-full bg-canvas" />
              </div>
            </section>
          ) : result ? (
            result.kind === 'success' ? (
              <SuccessResult result={result} />
            ) : (
              <WarningResult result={result} />
            )
          ) : errorMessage ? (
            <ErrorResult
              message={errorMessage}
              onRetry={
                canRetryRun ? () => { void runInstruction() } : undefined
              }
            />
          ) : catalogError ? (
            <ErrorResult
              message={catalogError}
              onRetry={retryCatalog}
              retryLabel="Muat Ulang Katalog"
            />
          ) : catalogLoading ? (
            <section
              aria-labelledby="agent-catalog-loading-heading"
              className="rounded-xl border border-line bg-surface p-5 sm:p-6"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
                  <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="agent-catalog-loading-heading" className="text-base font-bold text-ink">
                    Memuat Katalog Produk
                  </h2>
                  <p className="mt-0.5 text-sm text-muted" role="status" aria-live="polite">
                    Menyiapkan pilihan produk target untuk Agent.
                  </p>
                </div>
              </div>
            </section>
          ) : products.length === 0 ? (
            <section
              aria-labelledby="agent-empty-heading"
              className="rounded-xl border border-line bg-surface p-5 sm:p-6"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-800">
                  <Info className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="agent-empty-heading" className="text-base font-bold text-ink">
                    Katalog Produk Kosong
                  </h2>
                  <p className="mt-0.5 text-sm leading-relaxed text-muted">
                    Belum ada produk di katalog sehingga Agent belum dapat mencocokkan kebutuhan. Pastikan data katalog tersedia di backend.
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Button type="button" variant="secondary" onClick={retryCatalog}>
                  Muat Ulang Katalog
                </Button>
                <Link to="/app/needs/new" className={buttonClassName('secondary')}>
                  Ajukan Kebutuhan Manual
                </Link>
              </div>
            </section>
          ) : (
            <section
              aria-labelledby="agent-ready-heading"
              className="rounded-xl border border-line bg-surface p-5 sm:p-6"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
                  <Sparkles className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="agent-ready-heading" className="text-base font-bold text-ink">
                    Agent Siap Bekerja
                  </h2>
                  <p className="mt-0.5 text-sm text-muted">
                    Pilih produk, tulis instruksi, dan jalankan Agent untuk memulai analisis pembelian bersama.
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
                      <p className="mt-0.5 text-sm text-muted">{tool.description}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <p className="mt-4 flex items-start gap-2 text-xs text-muted">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                Yang ditampilkan adalah ringkasan tindakan dan hasil tiap tool, bukan chain-of-thought internal AI. Agent hanya membuat draft (pending_approval); finalisasi memerlukan persetujuan semua peserta.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
