import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  FileText,
  LoaderCircle,
  Lock,
  SearchX,
  ShieldCheck,
  TriangleAlert,
  UserPlus,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageError, PageLoading } from '../../components/shared/PageState'
import { StatusBadge } from '../../components/shared/StatusBadge'
import { Button } from '../../components/ui/Button'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { SelectField, TextField } from '../../components/ui/FormFields'
import { Modal } from '../../components/ui/Modal'
import { useApiData } from '../../hooks/useApiData'
import { ApiError, getErrorMessage } from '../../services/api'
import {
  finalizeGroupOrder,
  getGroupOrder,
  reviseGroupOrder,
} from '../../services/orders'
import { getProduct } from '../../services/products'
import { useApp } from '../../store/AppContext'
import type { GroupOrder, ProductDetail } from '../../types'
import { formatDateTime, formatRupiah } from '../../utils/format'

interface GroupOrderDetailData {
  order: GroupOrder | null
  product: ProductDetail | null
}

const emptyDetail: GroupOrderDetailData = { order: null, product: null }

const AUTO_REFRESH_MIN_INTERVAL_MS = 5000

const backLinkClassName =
  '-ml-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-muted transition-colors hover:bg-surface hover:text-brand-dark'

export default function GroupOrderDetailPage() {
  const { orderId } = useParams()
  const { currentBusiness, refreshPendingApprovals } = useApp()
  const loadDetail = useCallback(async (): Promise<GroupOrderDetailData> => {
    if (!orderId) {
      throw new ApiError(400, 'INVALID_ORDER_ID', 'ID group order tidak valid.')
    }
    const order = await getGroupOrder(orderId)
    let product: ProductDetail | null = null
    if (order.productId) {
      try {
        product = await getProduct(order.productId)
      } catch {
        // Detail produk bersifat pelengkap; data utama group order tetap tampil.
        product = null
      }
    }
    return { order, product }
  }, [orderId])
  const {
    data,
    loading,
    error,
    reload,
    setData,
  } = useApiData<GroupOrderDetailData>(loadDetail, emptyDetail)
  const [finalizeOpen, setFinalizeOpen] = useState(false)
  const [finalizeError, setFinalizeError] = useState<string | null>(null)
  const [finalizing, setFinalizing] = useState(false)
  const [justFinalized, setJustFinalized] = useState(false)
  const [reviseOpen, setReviseOpen] = useState(false)
  const [reviseQuantities, setReviseQuantities] = useState<
    Record<string, string>
  >({})
  const [reviseSupplierId, setReviseSupplierId] = useState('')
  const [reviseError, setReviseError] = useState<string | null>(null)
  const [revising, setRevising] = useState(false)
  const [revisionNotice, setRevisionNotice] = useState<string | null>(null)
  const lastAutoRefreshRef = useRef(0)
  const isPendingApproval = data.order?.status === 'pending_approval'

  useEffect(() => {
    if (!isPendingApproval || finalizeOpen || reviseOpen) return

    const refreshOnReturn = () => {
      if (document.visibilityState !== 'visible') return
      const now = Date.now()
      if (now - lastAutoRefreshRef.current < AUTO_REFRESH_MIN_INTERVAL_MS) return
      lastAutoRefreshRef.current = now
      void reload({ silent: true })
    }

    window.addEventListener('focus', refreshOnReturn)
    document.addEventListener('visibilitychange', refreshOnReturn)
    return () => {
      window.removeEventListener('focus', refreshOnReturn)
      document.removeEventListener('visibilitychange', refreshOnReturn)
    }
  }, [isPendingApproval, finalizeOpen, reviseOpen, reload])

  const backLink = (
    <Link to="/app/group-orders" className={backLinkClassName}>
      <ArrowLeft className="size-4" aria-hidden="true" />
      Kembali ke Group Buying
    </Link>
  )

  if (loading) {
    return (
      <div className="space-y-5">
        {backLink}
        <PageLoading label="Memuat workspace group order..." />
      </div>
    )
  }

  if (error) {
    const locked =
      error instanceof ApiError &&
      (error.status === 403 || error.code === 'FORBIDDEN')
    const notFound =
      error instanceof ApiError &&
      (error.status === 404 ||
        error.status === 400 ||
        error.code === 'GROUP_ORDER_NOT_FOUND')

    if (locked) {
      return (
        <div className="space-y-5">
          {backLink}
          <EmptyState
            icon={Lock}
            title="Workspace ini milik UMKM lain"
            description="Group order hanya dapat dibuka oleh UMKM yang menjadi peserta dalam draft tersebut."
            action={
              <Link
                to="/app/group-orders"
                className={buttonClassName('primary')}
              >
                Kembali ke Group Buying
              </Link>
            }
          />
        </div>
      )
    }

    if (notFound) {
      return (
        <div className="space-y-5">
          {backLink}
          <EmptyState
            icon={SearchX}
            title="Group order tidak ditemukan"
            description="Group order yang Anda cari tidak tersedia. Periksa kembali tautan atau pilih group order lain dari daftar."
            action={
              <Link
                to="/app/group-orders"
                className={buttonClassName('primary')}
              >
                Lihat Daftar Group Order
              </Link>
            }
          />
        </div>
      )
    }

    return (
      <div className="space-y-5">
        {backLink}
        <PageError
          title="Gagal memuat group order"
          message={getErrorMessage(
            error,
            'Workspace group order tidak dapat dimuat. Silakan coba lagi.',
          )}
          onRetry={() => {
            void reload()
          }}
        />
      </div>
    )
  }

  const order = data.order
  if (!order) {
    return (
      <div className="space-y-5">
        {backLink}
        <EmptyState
          icon={SearchX}
          title="Group order tidak ditemukan"
          description="Group order yang Anda cari tidak tersedia. Periksa kembali tautan atau pilih group order lain dari daftar."
          action={
            <Link
              to="/app/group-orders"
              className={buttonClassName('primary')}
            >
              Lihat Daftar Group Order
            </Link>
          }
        />
      </div>
    )
  }

  if (!currentBusiness) {
    return (
      <div className="space-y-5">
        {backLink}
        <PageError
          title="Data usaha belum tersedia"
          message="Akun Anda belum terhubung dengan data usaha. Silakan keluar lalu masuk kembali, atau hubungi admin bila masalah berlanjut."
        />
      </div>
    )
  }

  const businessId = currentBusiness.id
  const product = data.product
  const productName =
    product?.name ??
    order.items.find((item) => item.productId === order.productId)
      ?.productName ??
    order.items[0]?.productName ??
    'Produk'
  const unit =
    product?.unit ??
    order.items.find((item) => item.productId === order.productId)?.unit ??
    order.items[0]?.unit ??
    'unit'
  const supplierName = order.supplier?.name ?? 'Supplier'
  const supplierDescription = order.supplier?.description ?? null
  const productSpecs = product
    ? [product.category, product.size, product.material]
        .filter(Boolean)
        .join(' · ')
    : 'Detail produk tidak tersedia'
  const businessName = (id: string, fallback?: string | null) =>
    fallback ||
    order.items.find((item) => item.businessId === id)?.businessName ||
    order.approvals.find((approval) => approval.businessId === id)
      ?.businessName ||
    'UMKM'

  const ownItem = order.items.find((item) => item.businessId === businessId)
  const isActiveParticipant = Boolean(ownItem)
  const ownApproval = order.approvals.find(
    (approval) => approval.businessId === businessId,
  )
  const ownShare = ownItem?.subtotal ?? 0
  const unitPrice =
    ownItem?.unitPrice ??
    order.items.find((item) => item.productId === order.productId)?.unitPrice ??
    order.items[0]?.unitPrice ??
    0
  const approvedCount = order.approvals.filter(
    (approval) => approval.status === 'approved',
  ).length
  const pendingOthers = order.approvals.filter(
    (approval) =>
      approval.status === 'pending' && approval.businessId !== businessId,
  )
  const rejectedApprovals = order.approvals.filter(
    (approval) => approval.status === 'rejected',
  )
  const supplierOptions = product
    ? [
        ...new Map(
          product.supplierPrices.map((price) => [
            price.supplierId,
            {
              value: price.supplierId,
              label: price.supplierName ?? 'Supplier',
            },
          ]),
        ).values(),
      ]
    : []
  if (!supplierOptions.some((option) => option.value === order.supplierId)) {
    supplierOptions.push({
      value: order.supplierId,
      label: supplierName,
    })
  }

  function closeFinalizeModal() {
    if (finalizing) return
    setFinalizeOpen(false)
    setFinalizeError(null)
  }

  function openReviseModal() {
    if (!order || revising) return
    setReviseQuantities(
      Object.fromEntries(
        order.items.map((item) => [item.businessId, String(item.quantity)]),
      ),
    )
    setReviseSupplierId(order.supplierId)
    setReviseError(null)
    setReviseOpen(true)
  }

  function closeReviseModal() {
    if (revising) return
    setReviseOpen(false)
    setReviseError(null)
  }

  async function handleRevise() {
    if (!order || revising) return
    const items: Array<{ businessId: string; quantity: number }> = []
    for (const item of order.items) {
      const raw = (reviseQuantities[item.businessId] ?? '').trim()
      if (!/^[1-9][0-9]*$/.test(raw)) {
        setReviseError(
          'Jumlah setiap peserta harus bilangan bulat minimal 1.',
        )
        return
      }
      const quantity = Number(raw)
      if (!Number.isSafeInteger(quantity) || quantity > 1_000_000) {
        setReviseError('Jumlah maksimal 1.000.000 per peserta.')
        return
      }
      items.push({ businessId: item.businessId, quantity })
    }

    setRevising(true)
    setReviseError(null)
    try {
      const updated = await reviseGroupOrder(order.id, {
        ...(reviseSupplierId ? { supplierId: reviseSupplierId } : {}),
        items,
      })
      setData((prev) => ({ ...prev, order: updated }))
      setReviseOpen(false)
      setJustFinalized(false)
      setRevisionNotice(
        `Draft direvisi ke versi ${updated.draftVersion}. Persetujuan sebelumnya tidak berlaku—semua peserta perlu menyetujui ulang.`,
      )
      await refreshPendingApprovals()
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : ''
      setReviseError(
        getErrorMessage(caught, 'Gagal merevisi draft. Silakan coba lagi.'),
      )
      if (code === 'ORDER_ALREADY_FINALIZED' || code === 'FORBIDDEN') {
        setReviseOpen(false)
        await reload()
      }
    } finally {
      setRevising(false)
    }
  }

  async function handleFinalize() {
    if (!order || finalizing) return
    setFinalizing(true)
    setFinalizeError(null)
    try {
      const updated = await finalizeGroupOrder(order.id)
      setData((prev) => ({ ...prev, order: updated }))
      setFinalizeOpen(false)
      setJustFinalized(true)
      setRevisionNotice(null)
      await refreshPendingApprovals()
    } catch (caught) {
      setFinalizeError(
        getErrorMessage(
          caught,
          'Gagal memfinalisasi pesanan. Silakan coba lagi.',
        ),
      )
    } finally {
      setFinalizing(false)
    }
  }

  const reviseButton = isActiveParticipant ? (
    <Button variant="secondary" className="mt-2.5 w-full" onClick={openReviseModal}>
      <FileText className="size-4" aria-hidden="true" />
      Revisi Draft
    </Button>
  ) : null

  const shareBox = (
    <div className="rounded-lg border border-line bg-canvas p-3.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-muted">Bagian Anda</span>
        <span className="text-base font-extrabold text-ink">
          {formatRupiah(ownShare)}
        </span>
      </div>
      <p className="mt-1 text-xs text-muted">
        {ownItem
          ? `${ownItem.quantity} ${unit} × ${formatRupiah(ownItem.unitPrice)}`
          : 'Tidak ada item milik UMKM Anda pada draft ini.'}
      </p>
    </div>
  )

  let actionCard: ReactNode

  if (order.status === 'pending_approval' && ownApproval?.status === 'pending') {
    actionCard = (
      <section
        aria-labelledby="next-step-heading"
        className="rounded-xl border border-line bg-surface p-5"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-amber-50 text-amber-800">
          <Clock3 className="size-5" aria-hidden="true" />
        </span>
        <h2 id="next-step-heading" className="mt-3 text-base font-bold text-ink">
          Menunggu keputusan Anda
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Draft ini membutuhkan persetujuan Anda. Tinjau rincian biaya dan
          peserta, lalu setujui atau tolak beserta alasannya.
        </p>
        <div className="mt-4">{shareBox}</div>
        <Link
          to={`/app/approvals/${ownApproval.id}`}
          className={buttonClassName('primary', 'mt-4 w-full')}
        >
          Periksa Persetujuan
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        {reviseButton}
        <p className="mt-3 text-xs text-muted">
          {approvedCount} dari {order.approvals.length} peserta sudah
          menyetujui.
        </p>
      </section>
    )
  } else if (order.status === 'pending_approval') {
    actionCard = (
      <section
        aria-labelledby="next-step-heading"
        className="rounded-xl border border-line bg-surface p-5"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-green-50 text-green-700">
          <CheckCircle2 className="size-5" aria-hidden="true" />
        </span>
        <h2 id="next-step-heading" className="mt-3 text-base font-bold text-ink">
          {ownApproval?.status === 'approved'
            ? 'Anda sudah menyetujui'
            : 'Menunggu peserta lain'}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          {pendingOthers.length > 0
            ? `Menunggu persetujuan ${pendingOthers.length} peserta lain: ${pendingOthers
                .map((approval) =>
                  businessName(approval.businessId, approval.businessName),
                )
                .join(', ')}.`
            : 'Semua peserta sudah memberikan keputusan.'}
        </p>
        <div className="mt-4">{shareBox}</div>
        {ownApproval && (
          <Link
            to={`/app/approvals/${ownApproval.id}`}
            className={buttonClassName('secondary', 'mt-4 w-full')}
          >
            Lihat Keputusan Saya
          </Link>
        )}
        {reviseButton}
      </section>
    )
  } else if (order.status === 'approved') {
    actionCard = (
      <section
        aria-labelledby="next-step-heading"
        className="rounded-xl border border-green-200 bg-surface p-5"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-green-50 text-green-700">
          <CheckCircle2 className="size-5" aria-hidden="true" />
        </span>
        <h2 id="next-step-heading" className="mt-3 text-base font-bold text-ink">
          Siap difinalisasi
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Semua {order.approvals.length} peserta sudah menyetujui draft. Salah
          satu peserta dapat memfinalisasi agar pesanan tercatat di riwayat
          pembelian.
        </p>
        <div className="mt-4">{shareBox}</div>
        <Button
          className="mt-4 w-full"
          onClick={() => {
            setFinalizeError(null)
            setFinalizeOpen(true)
          }}
        >
          <Check className="size-4" aria-hidden="true" />
          Finalisasi Pesanan
        </Button>
        {reviseButton}
        <p className="mt-3 text-xs text-muted">
          Rincian biaya dan peserta tidak berubah setelah difinalisasi.
        </p>
      </section>
    )
  } else if (
    order.status === 'needs_revision' ||
    order.status === 'rejected'
  ) {
    actionCard = (
      <section
        aria-labelledby="next-step-heading"
        className="rounded-xl border border-red-200 bg-red-50 p-5"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-surface text-red-700">
          <TriangleAlert className="size-5" aria-hidden="true" />
        </span>
        <h2
          id="next-step-heading"
          className="mt-3 text-base font-bold text-red-900"
        >
          Draft ditolak
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-red-800">
          Draft ini tidak dapat difinalisasi karena ada penolakan. Tinjau
          alasannya, lalu revisi draft untuk membuat versi baru yang harus
          disetujui ulang oleh semua peserta.
        </p>

        {rejectedApprovals.length > 0 && (
          <ul className="mt-3 space-y-2">
            {rejectedApprovals.map((approval) => (
              <li
                key={approval.id}
                className="rounded-lg border border-red-200 bg-surface p-3"
              >
                <p className="text-xs font-bold text-ink">
                  Ditolak oleh{' '}
                  {businessName(approval.businessId, approval.businessName)}
                </p>
                <p className="mt-1 text-sm text-red-700">
                  {approval.rejectionReason ?? 'Tanpa alasan tercatat.'}
                </p>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-col gap-2.5">
          {isActiveParticipant && (
            <Button className="w-full" onClick={openReviseModal}>
              <FileText className="size-4" aria-hidden="true" />
              Revisi Draft
            </Button>
          )}
          <Link
            to={
              order.productId
                ? `/app/needs/new?product=${order.productId}`
                : '/app/needs/new'
            }
            className={buttonClassName('secondary', 'w-full')}
          >
            Ajukan Kebutuhan Baru
          </Link>
          <Link
            to="/app/group-orders"
            className={buttonClassName('secondary', 'w-full')}
          >
            Kembali ke Group Buying
          </Link>
        </div>
      </section>
    )
  } else if (order.status === 'finalized') {
    actionCard = (
      <section
        aria-labelledby="next-step-heading"
        className="rounded-xl border border-green-200 bg-surface p-5"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-green-50 text-green-700">
          <BadgeCheck className="size-5" aria-hidden="true" />
        </span>
        <h2 id="next-step-heading" className="mt-3 text-base font-bold text-ink">
          Pesanan selesai
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Group order telah difinalisasi dan tercatat di riwayat pembelian.
          Tidak ada aksi lanjutan yang diperlukan di workspace ini.
        </p>
        <div className="mt-4">{shareBox}</div>
        <div className="mt-4 flex flex-col gap-2.5">
          <Link to="/app/orders" className={buttonClassName('primary', 'w-full')}>
            Lihat Riwayat Pesanan
          </Link>
          <Link
            to="/app/group-orders"
            className={buttonClassName('secondary', 'w-full')}
          >
            Kembali ke Group Buying
          </Link>
        </div>
      </section>
    )
  } else {
    actionCard = (
      <section
        aria-labelledby="next-step-heading"
        className="rounded-xl border border-line bg-surface p-5"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-canvas text-muted">
          <FileText className="size-5" aria-hidden="true" />
        </span>
        <h2 id="next-step-heading" className="mt-3 text-base font-bold text-ink">
          Draft masih disusun
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Draft ini belum diajukan untuk persetujuan. Periksa kembali nanti
          atau hubungi peserta lain.
        </p>
      </section>
    )
  }

  return (
    <div className="space-y-5">
      {backLink}

      {justFinalized && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            Group order {order.orderNumber} berhasil difinalisasi dan sekarang
            tercatat di riwayat pembelian.
          </span>
        </div>
      )}

      {revisionNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
        >
          <TriangleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{revisionNotice}</span>
        </div>
      )}

      <header className="border-b border-line pb-7">
        <div className="flex items-center gap-2">
          <span className="flex gap-[3px]" aria-hidden="true">
            <span className="size-1.5 rounded-[1px] bg-brand" />
            <span className="size-1.5 rounded-[1px] bg-pixel-3" />
          </span>
          <p className="text-xs font-bold tracking-[0.16em] text-brand uppercase">
            Workspace Group Order
          </p>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-4xl leading-[1.02] tracking-[-0.01em] break-words text-ink sm:text-5xl">
            {order.orderNumber}
          </h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="mt-3 text-sm text-muted">
          Draft versi {order.draftVersion} · Dibuat{' '}
          {formatDateTime(order.createdAt)} · Terakhir diperbarui{' '}
          {formatDateTime(order.updatedAt)}
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
        <div className="order-2 min-w-0 space-y-6 lg:order-1">
          <section
            aria-labelledby="order-summary-heading"
            className="rounded-xl border border-line bg-surface p-5 sm:p-6"
          >
            <h2
              id="order-summary-heading"
              className="text-base font-bold text-ink"
            >
              Ringkasan pesanan
            </h2>

            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
              {product?.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt=""
                  className="h-20 w-28 shrink-0 rounded-lg border border-line bg-canvas object-cover"
                />
              ) : (
                <div className="flex h-20 w-28 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas text-[11px] font-medium text-muted">
                  Tanpa gambar
                </div>
              )}
              <div className="min-w-0">
                <p className="text-lg font-bold text-ink">{productName}</p>
                <p className="mt-0.5 text-sm text-muted">{productSpecs}</p>
                <p className="mt-1 text-sm text-muted">
                  Supplier:{' '}
                  <span className="font-semibold text-ink">
                    {supplierName}
                  </span>
                  {supplierDescription ? ` — ${supplierDescription}` : ''}
                </p>
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-5 sm:grid-cols-4">
              <div>
                <dt className="text-xs text-muted">Total kebutuhan</dt>
                <dd className="mt-1 text-base font-extrabold text-ink">
                  {order.totalQuantity} {unit}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Harga per unit</dt>
                <dd className="mt-1 text-base font-extrabold text-ink">
                  {formatRupiah(unitPrice)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Total pembelian</dt>
                <dd className="mt-1 text-base font-extrabold text-brand-dark">
                  {formatRupiah(order.totalAmount)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Bagian Anda</dt>
                <dd className="mt-1 text-base font-extrabold text-ink">
                  {formatRupiah(ownShare)}
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="cost-split-heading"
            className="overflow-hidden rounded-xl border border-line bg-surface"
          >
            <div className="border-b border-line px-5 py-4 sm:px-6">
              <h2
                id="cost-split-heading"
                className="text-base font-bold text-ink"
              >
                Pembagian biaya peserta
              </h2>
              <p className="mt-0.5 text-sm text-muted">
                Setiap UMKM membayar sesuai jumlah kebutuhannya dengan harga
                unit yang sama.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <caption className="sr-only">
                  Rincian pembagian biaya peserta {order.orderNumber}
                </caption>
                <thead className="bg-canvas text-xs tracking-wider text-muted uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                      UMKM
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Jumlah
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Harga/unit
                    </th>
                    <th
                      scope="col"
                      className="px-5 py-3 text-right font-semibold sm:px-6"
                    >
                      Subtotal
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {order.items.map((item) => {
                    const isOwn = item.businessId === businessId
                    return (
                      <tr
                        key={item.businessId}
                        className={isOwn ? 'bg-brand-light/40' : undefined}
                      >
                        <th
                          scope="row"
                          className="px-5 py-3.5 text-left font-semibold text-ink sm:px-6"
                        >
                          {businessName(item.businessId, item.businessName)}
                          {isOwn && (
                            <span className="ml-2 inline-flex rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand-dark">
                              Anda
                            </span>
                          )}
                        </th>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap text-ink">
                          {item.quantity} {unit}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap text-muted">
                          {formatRupiah(item.unitPrice)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold whitespace-nowrap text-ink sm:px-6">
                          {formatRupiah(item.subtotal)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot className="border-t border-line bg-canvas">
                  <tr>
                    <th
                      scope="row"
                      className="px-5 py-3.5 text-left text-sm font-bold text-ink sm:px-6"
                    >
                      Total
                    </th>
                    <td className="px-4 py-3.5 text-right text-sm font-semibold whitespace-nowrap text-ink">
                      {order.totalQuantity} {unit}
                    </td>
                    <td className="px-4 py-3.5" />
                    <td className="px-5 py-3.5 text-right text-sm font-extrabold whitespace-nowrap text-ink sm:px-6">
                      {formatRupiah(order.totalAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <section
            aria-labelledby="approvals-status-heading"
            className="overflow-hidden rounded-xl border border-line bg-surface"
          >
            <div className="flex flex-col gap-1 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2
                  id="approvals-status-heading"
                  className="text-base font-bold text-ink"
                >
                  Status persetujuan
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  Semua peserta harus menyetujui sebelum pesanan dapat
                  difinalisasi.
                </p>
              </div>
              <span className="text-sm font-semibold whitespace-nowrap text-ink">
                {approvedCount} dari {order.approvals.length} menyetujui
              </span>
            </div>

            <ul className="divide-y divide-line">
              {order.approvals.map((approval) => {
                const isOwn = approval.businessId === businessId
                return (
                  <li
                    key={approval.id}
                    className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {businessName(approval.businessId, approval.businessName)}
                        {isOwn && (
                          <span className="ml-2 inline-flex rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand-dark">
                            Anda
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {approval.status === 'pending'
                          ? `Draft dikirim ${formatDateTime(approval.createdAt)}`
                          : approval.respondedAt
                            ? `Diputuskan ${formatDateTime(approval.respondedAt)}`
                            : 'Sudah diputuskan'}
                      </p>
                      {approval.status === 'rejected' &&
                        approval.rejectionReason && (
                          <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-relaxed text-red-700">
                            <span className="font-semibold">
                              Alasan penolakan:
                            </span>{' '}
                            {approval.rejectionReason}
                          </p>
                        )}
                    </div>
                    <StatusBadge
                      status={approval.status}
                      className="shrink-0"
                    />
                  </li>
                )
              })}
            </ul>
          </section>

          {isActiveParticipant && order.status !== 'finalized' && (
            <section
              aria-labelledby="order-invitations-shortcut-heading"
              className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <h2
                  id="order-invitations-shortcut-heading"
                  className="text-xs font-bold tracking-wider text-brand-dark uppercase"
                >
                  Undang UMKM lain
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Kirim undangan lewat email terdaftar Himpun atau tautan sekali
                  pakai untuk draft {order.orderNumber} dari menu Undangan.
                </p>
              </div>
              <Link
                to={`/app/invitations?tab=create&orderId=${encodeURIComponent(order.id)}`}
                className={buttonClassName('secondary', 'shrink-0')}
              >
                <UserPlus className="size-4" aria-hidden="true" />
                Buat Undangan
              </Link>
            </section>
          )}
        </div>

        <div className="order-1 min-w-0 space-y-6 lg:order-2">
          {actionCard}

          <section
            aria-labelledby="recommendation-heading"
            className="rounded-xl border border-line bg-surface p-5"
          >
            <h2
              id="recommendation-heading"
              className="text-xs font-bold tracking-wider text-brand-dark uppercase"
            >
              Rekomendasi pengadaan
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink">
              {order.recommendation ??
                'Belum ada rekomendasi untuk group order ini.'}
            </p>
            <p className="mt-3 flex items-start gap-2 text-xs text-muted">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-brand"
                aria-hidden="true"
              />
              Rekomendasi disusun backend dari perbandingan harga tier supplier
              di database.
            </p>
          </section>
        </div>
      </div>

      <Modal
        open={finalizeOpen}
        onClose={closeFinalizeModal}
        title={`Finalisasi ${order.orderNumber}?`}
        description="Periksa ringkasan sebelum pesanan dikunci sebagai selesai."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeFinalizeModal}
              disabled={finalizing}
            >
              Batal
            </Button>
            <Button
              onClick={() => {
                void handleFinalize()
              }}
              disabled={finalizing}
            >
              {finalizing ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              {finalizing ? 'Memfinalisasi...' : 'Ya, Finalisasi Pesanan'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <dl className="grid grid-cols-1 gap-4 rounded-xl border border-line bg-canvas p-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Produk</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink">
                {productName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Supplier</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink">
                {supplierName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Total pembelian</dt>
              <dd className="mt-0.5 text-sm font-extrabold text-ink">
                {formatRupiah(order.totalAmount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Bagian Anda</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink">
                {formatRupiah(ownShare)}
              </dd>
            </div>
          </dl>
          <p className="text-sm leading-relaxed text-muted">
            Setelah difinalisasi, group order tercatat sebagai{' '}
            <span className="font-semibold text-ink">Selesai</span> di riwayat
            pembelian dan tidak dapat diubah lagi.
          </p>
          {finalizeError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              <CircleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{finalizeError}</span>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={reviseOpen}
        onClose={closeReviseModal}
        size="lg"
        title={`Revisi Draft ${order.orderNumber}`}
        description="Draft akan menjadi versi baru. Semua persetujuan sebelumnya tidak berlaku dan seluruh peserta harus menyetujui ulang."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeReviseModal}
              disabled={revising}
            >
              Batal
            </Button>
            <Button
              onClick={() => {
                void handleRevise()
              }}
              disabled={revising}
            >
              {revising ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              {revising ? 'Menyimpan...' : 'Simpan Revisi Draft'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-relaxed text-amber-900">
            <TriangleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>
              Menyimpan revisi membatalkan seluruh persetujuan sebelumnya—
              termasuk persetujuan yang sudah diberikan. Draft menjadi versi
              baru dan semua peserta wajib menyetujui ulang sebelum pesanan
              dapat difinalisasi.
            </p>
          </div>
          <p className="text-sm leading-relaxed text-muted">
            Harga dan total dihitung ulang backend dari harga tier supplier.
            Peserta tidak dihapus otomatis; ubah jumlah hanya bila memang
            diperlukan.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {order.items.map((item) => {
              const fieldId = `revise-quantity-${item.businessId}`
              return (
                <TextField
                  key={item.businessId}
                  id={fieldId}
                  label={`Jumlah ${businessName(item.businessId, item.businessName)} (${unit})`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={1_000_000}
                  step={1}
                  required
                  value={reviseQuantities[item.businessId] ?? ''}
                  disabled={revising}
                  onChange={(event) => {
                    const value = event.target.value
                    setReviseQuantities((prev) => ({
                      ...prev,
                      [item.businessId]: value,
                    }))
                    if (reviseError) setReviseError(null)
                  }}
                />
              )
            })}
          </div>
          <SelectField
            id="revise-supplier"
            label="Supplier"
            hint="Pilih supplier yang dipakai untuk harga tier draft ini."
            value={reviseSupplierId}
            options={supplierOptions}
            disabled={revising}
            onChange={(event) => {
              setReviseSupplierId(event.target.value)
              if (reviseError) setReviseError(null)
            }}
          />
          {reviseError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              <CircleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{reviseError}</span>
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
