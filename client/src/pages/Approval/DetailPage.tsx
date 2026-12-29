import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  Lock,
  SearchX,
  ShieldCheck,
  TriangleAlert,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageError, PageLoading } from '../../components/shared/PageState'
import { StatusBadge } from '../../components/shared/StatusBadge'
import { Button } from '../../components/ui/Button'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { TextareaField } from '../../components/ui/FormFields'
import { Modal } from '../../components/ui/Modal'
import { useApiData } from '../../hooks/useApiData'
import {
  getApprovalDetail,
  respondToApproval,
} from '../../services/approvals'
import { ApiError, getErrorMessage } from '../../services/api'
import { getProduct } from '../../services/products'
import { useApp } from '../../store/AppContext'
import type { ApprovalDetail, GroupOrder, ProductDetail } from '../../types'
import { formatDateTime, formatRupiah } from '../../utils/format'

type DecisionModal = 'approve' | 'reject'

interface Notice {
  kind: 'approved' | 'rejected'
  text: string
}

interface ApprovalDetailData {
  approval: ApprovalDetail['approval'] | null
  order: GroupOrder | null
  product: ProductDetail | null
}

const emptyDetail: ApprovalDetailData = {
  approval: null,
  order: null,
  product: null,
}

const AUTO_REFRESH_MIN_INTERVAL_MS = 5000

const backLinkClassName =
  '-ml-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-muted transition-colors hover:bg-surface hover:text-brand-dark'

export default function ApprovalDetailPage() {
  const { approvalId } = useParams()
  const { currentBusiness, refreshPendingApprovals } = useApp()
  const loadDetail = useCallback(async (): Promise<ApprovalDetailData> => {
    if (!approvalId) {
      throw new ApiError(
        400,
        'INVALID_APPROVAL_ID',
        'ID persetujuan tidak valid.',
      )
    }
    const { approval, order } = await getApprovalDetail(approvalId)
    let product: ProductDetail | null = null
    if (order.productId) {
      try {
        product = await getProduct(order.productId)
      } catch {
        // Detail produk bersifat pelengkap; data utama persetujuan tetap tampil.
        product = null
      }
    }
    return { approval, order, product }
  }, [approvalId])
  const {
    data,
    loading,
    error,
    reload,
  } = useApiData<ApprovalDetailData>(loadDetail, emptyDetail)
  const [modal, setModal] = useState<DecisionModal | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string | undefined>(undefined)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const lastAutoRefreshRef = useRef(0)
  const isPendingApproval = data.order?.status === 'pending_approval'

  useEffect(() => {
    if (!isPendingApproval || modal !== null) return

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
  }, [isPendingApproval, modal, reload])

  const backLink = (
    <Link to="/app/approvals" className={backLinkClassName}>
      <ArrowLeft className="size-4" aria-hidden="true" />
      Kembali ke Persetujuan
    </Link>
  )

  if (loading) {
    return (
      <div className="space-y-5">
        {backLink}
        <PageLoading label="Memuat detail persetujuan..." />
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
        error.code === 'APPROVAL_NOT_FOUND')

    if (locked) {
      return (
        <div className="space-y-5">
          {backLink}
          <EmptyState
            icon={Lock}
            title="Persetujuan ini milik UMKM lain"
            description="Keputusan atas draft hanya dapat dilihat dan diberikan oleh UMKM yang bersangkutan."
            action={
              <Link to="/app/approvals" className={buttonClassName('primary')}>
                Kembali ke Persetujuan
              </Link>
            }
          />
        </div>
      )
    }

    const stale =
      error instanceof ApiError && error.code === 'APPROVAL_STALE_VERSION'
    if (stale) {
      return (
        <div className="space-y-5">
          {backLink}
          <EmptyState
            icon={TriangleAlert}
            title="Draft sudah direvisi"
            description="Persetujuan ini berasal dari versi draft lama. Semua peserta perlu meninjau dan menyetujui versi terbaru."
            action={
              <>
                <Button
                  onClick={() => {
                    void reload()
                  }}
                >
                  Muat Ulang Status
                </Button>
                <Link
                  to="/app/approvals"
                  className={buttonClassName('secondary')}
                >
                  Kembali ke Persetujuan
                </Link>
              </>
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
            title="Persetujuan tidak ditemukan"
            description="Draft yang Anda cari tidak tersedia. Periksa kembali tautan atau pilih persetujuan lain dari daftar."
            action={
              <Link to="/app/approvals" className={buttonClassName('primary')}>
                Lihat Daftar Persetujuan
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
          title="Gagal memuat persetujuan"
          message={getErrorMessage(
            error,
            'Detail persetujuan tidak dapat dimuat. Silakan coba lagi.',
          )}
          onRetry={() => {
            void reload()
          }}
        />
      </div>
    )
  }

  const order = data.order
  const approval = data.approval
  if (!order || !approval) {
    return (
      <div className="space-y-5">
        {backLink}
        <EmptyState
          icon={SearchX}
          title="Persetujuan tidak ditemukan"
          description="Draft yang Anda cari tidak tersedia. Periksa kembali tautan atau pilih persetujuan lain dari daftar."
          action={
            <Link to="/app/approvals" className={buttonClassName('primary')}>
              Lihat Daftar Persetujuan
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

  if (approval.businessId !== currentBusiness.id) {
    return (
      <div className="space-y-5">
        {backLink}
        <EmptyState
          icon={Lock}
          title="Persetujuan ini milik UMKM lain"
          description="Keputusan atas draft hanya dapat dilihat dan diberikan oleh UMKM yang bersangkutan."
          action={
            <Link to="/app/approvals" className={buttonClassName('primary')}>
              Kembali ke Persetujuan
            </Link>
          }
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
    ? [
        product.category,
        product.size,
        product.material,
        `satuan ${product.unit}`,
      ]
        .filter(Boolean)
        .join(' · ')
    : 'Detail produk tidak tersedia'
  const businessName = (id: string, fallback?: string | null) =>
    fallback ||
    order.items.find((item) => item.businessId === id)?.businessName ||
    order.approvals.find((item) => item.businessId === id)?.businessName ||
    'UMKM'
  const ownItem = order.items.find((item) => item.businessId === businessId)
  const ownShare = ownItem?.subtotal ?? 0
  const unitPrice =
    ownItem?.unitPrice ??
    order.items.find((item) => item.productId === order.productId)?.unitPrice ??
    order.items[0]?.unitPrice ??
    0
  const approvedCount = order.approvals.filter(
    (item) => item.status === 'approved',
  ).length
  const pendingOthers = order.approvals.filter(
    (item) => item.id !== approval.id && item.status === 'pending',
  )
  const rejectedApprovals = order.approvals.filter(
    (item) => item.status === 'rejected',
  )
  const allOthersApproved = order.approvals.every(
    (item) => item.id === approval.id || item.status === 'approved',
  )

  function closeModal() {
    if (submitting) return
    setModal(null)
    setActionError(null)
    setReasonError(undefined)
  }

  function openApprove() {
    if (submitting) return
    setActionError(null)
    setModal('approve')
  }

  function openReject() {
    if (submitting) return
    setReason('')
    setReasonError(undefined)
    setActionError(null)
    setModal('reject')
  }

  async function submitDecision(decision: 'approved' | 'rejected') {
    if (!order || !approval || submitting) return
    let rejectionReason = ''
    if (decision === 'rejected') {
      rejectionReason = reason.trim()
      if (!rejectionReason) {
        setReasonError('Alasan penolakan wajib diisi.')
        document.getElementById('reject-reason')?.focus()
        return
      }
      if (rejectionReason.length > 500) {
        setReasonError('Alasan penolakan maksimal 500 karakter.')
        document.getElementById('reject-reason')?.focus()
        return
      }
    }

    setSubmitting(true)
    setActionError(null)
    try {
      const result = await respondToApproval(
        approval.id,
        decision === 'approved'
          ? { decision: 'approved' }
          : { decision: 'rejected', rejectionReason },
      )
      setModal(null)
      setActionError(null)
      setReasonError(undefined)
      setReason('')
      if (decision === 'approved') {
        setNotice({
          kind: 'approved',
          text:
            result.groupOrderStatus === 'approved'
              ? `Anda menyetujui ${order.orderNumber}. Semua peserta sudah setuju—group order siap difinalisasi.`
              : `Anda menyetujui ${order.orderNumber}. Masih menunggu peserta lain sebelum dapat difinalisasi.`,
        })
      } else {
        setNotice({
          kind: 'rejected',
          text: `Anda menolak ${order.orderNumber}. Group order berstatus Ditolak dan tidak dapat difinalisasi.`,
        })
      }
      await Promise.all([reload(), refreshPendingApprovals()])
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : ''
      if (
        code === 'APPROVAL_STALE_VERSION' ||
        code === 'APPROVAL_ALREADY_RESPONDED' ||
        code === 'ORDER_NOT_PENDING'
      ) {
        setModal(null)
        setActionError(null)
        setReasonError(undefined)
        setReason('')
        await Promise.all([reload(), refreshPendingApprovals()])
        return
      }
      setActionError(
        getErrorMessage(
          caught,
          decision === 'approved'
            ? 'Persetujuan gagal disimpan. Silakan coba lagi.'
            : 'Penolakan gagal disimpan. Silakan coba lagi.',
        ),
      )
    } finally {
      setSubmitting(false)
    }
  }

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

  if (order.status === 'pending_approval' && approval.status === 'pending') {
    actionCard = (
      <section
        aria-labelledby="decision-heading"
        className="rounded-xl border border-amber-200 bg-surface p-5"
      >
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-800">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="decision-heading"
              className="text-base font-bold text-ink"
            >
              Keputusan Anda diperlukan
            </h2>
            <p className="mt-0.5 text-sm leading-relaxed text-muted">
              Periksa pembagian biaya dan peserta di samping. Setujui draft
              untuk melanjutkan, atau tolak dengan alasan yang jelas.
            </p>
          </div>
        </div>

        <div className="mt-4">{shareBox}</div>

        <p className="mt-3 text-xs leading-relaxed text-muted">
          {approvedCount} dari {order.approvals.length} peserta sudah
          menyetujui
          {pendingOthers.length > 0
            ? ` · Menunggu keputusan ${pendingOthers
                .map((item) =>
                  businessName(item.businessId, item.businessName),
                )
                .join(', ')}.`
            : '.'}
        </p>

        <div className="mt-4 flex flex-col gap-2.5">
          <Button className="w-full" onClick={openApprove}>
            <Check className="size-4" aria-hidden="true" />
            Setujui Draft
          </Button>
          <Button variant="danger" className="w-full" onClick={openReject}>
            <XCircle className="size-4" aria-hidden="true" />
            Tolak Draft
          </Button>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Keputusan dikonfirmasi sebelum disimpan dan tidak dapat diubah
          setelahnya. Tanpa persetujuan semua peserta, pesanan tidak dapat
          difinalisasi.
        </p>
      </section>
    )
  } else if (order.status === 'pending_approval') {
    actionCard = (
      <section
        aria-labelledby="decision-heading"
        className="rounded-xl border border-line bg-surface p-5"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-green-50 text-green-700">
          <CheckCircle2 className="size-5" aria-hidden="true" />
        </span>
        <h2 id="decision-heading" className="mt-3 text-base font-bold text-ink">
          Anda sudah menyetujui
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          {pendingOthers.length > 0
            ? `Draft masih menunggu persetujuan ${pendingOthers.length} peserta lain: ${pendingOthers
                .map((item) =>
                  businessName(item.businessId, item.businessName),
                )
                .join(', ')}.`
            : 'Draft masih menunggu persetujuan peserta lain.'}
        </p>
        <div className="mt-4">{shareBox}</div>
        <Link
          to={`/app/group-orders/${order.id}`}
          className={buttonClassName('secondary', 'mt-4 w-full')}
        >
          Buka Workspace Group Order
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </section>
    )
  } else if (order.status === 'approved') {
    actionCard = (
      <section
        aria-labelledby="decision-heading"
        className="rounded-xl border border-green-200 bg-surface p-5"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-green-50 text-green-700">
          <BadgeCheck className="size-5" aria-hidden="true" />
        </span>
        <h2 id="decision-heading" className="mt-3 text-base font-bold text-ink">
          Semua peserta setuju
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Draft telah disetujui semua peserta. Buka workspace untuk
          memfinalisasi pesanan agar tercatat di riwayat pembelian.
        </p>
        <div className="mt-4">{shareBox}</div>
        <Link
          to={`/app/group-orders/${order.id}`}
          className={buttonClassName('primary', 'mt-4 w-full')}
        >
          Buka Workspace &amp; Finalisasi
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </section>
    )
  } else if (order.status === 'finalized') {
    actionCard = (
      <section
        aria-labelledby="decision-heading"
        className="rounded-xl border border-green-200 bg-surface p-5"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-green-50 text-green-700">
          <BadgeCheck className="size-5" aria-hidden="true" />
        </span>
        <h2 id="decision-heading" className="mt-3 text-base font-bold text-ink">
          Pesanan selesai
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Group order sudah difinalisasi dan tercatat di riwayat pembelian.
          Tidak ada keputusan lanjutan yang diperlukan.
        </p>
        <div className="mt-4">{shareBox}</div>
        <div className="mt-4 flex flex-col gap-2.5">
          <Link
            to="/app/orders"
            className={buttonClassName('primary', 'w-full')}
          >
            Lihat Riwayat Pesanan
          </Link>
          <Link
            to={`/app/group-orders/${order.id}`}
            className={buttonClassName('secondary', 'w-full')}
          >
            Buka Workspace
          </Link>
        </div>
      </section>
    )
  } else if (
    order.status === 'needs_revision' ||
    order.status === 'rejected'
  ) {
    const ownRejected = approval.status === 'rejected'
    actionCard = (
      <section
        aria-labelledby="decision-heading"
        className="rounded-xl border border-red-200 bg-red-50 p-5"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-surface text-red-700">
          <TriangleAlert className="size-5" aria-hidden="true" />
        </span>
        <h2
          id="decision-heading"
          className="mt-3 text-base font-bold text-red-900"
        >
          {ownRejected ? 'Anda menolak draft ini' : 'Draft ditolak'}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-red-800">
          {ownRejected
            ? 'Group order tidak dapat difinalisasi. Buka workspace untuk merevisi draft menjadi versi baru yang perlu disetujui ulang.'
            : 'Peserta lain menolak draft ini, sehingga keputusan Anda tidak lagi menentukan kelanjutan pesanan. Tinjau alasannya di daftar peserta, lalu revisi draft melalui workspace.'}
        </p>

        {ownRejected && approval.rejectionReason && (
          <p className="mt-3 rounded-lg border border-red-200 bg-surface px-3.5 py-3 text-sm leading-relaxed text-red-700">
            <span className="font-semibold">Alasan Anda:</span>{' '}
            {approval.rejectionReason}
          </p>
        )}
        {!ownRejected && rejectedApprovals.length > 0 && (
          <ul className="mt-3 space-y-2">
            {rejectedApprovals.map((item) => (
              <li
                key={item.id}
                className="rounded-lg border border-red-200 bg-surface p-3"
              >
                <p className="text-xs font-bold text-ink">
                  Ditolak oleh{' '}
                  {businessName(item.businessId, item.businessName)}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-red-700">
                  {item.rejectionReason ?? 'Tanpa alasan tercatat.'}
                </p>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-col gap-2.5">
          <Link
            to={`/app/group-orders/${order.id}`}
            className={buttonClassName('primary', 'w-full')}
          >
            Buka Workspace & Revisi Draft
          </Link>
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
        </div>
      </section>
    )
  } else {
    actionCard = (
      <section
        aria-labelledby="decision-heading"
        className="rounded-xl border border-line bg-surface p-5"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-canvas text-muted">
          <ShieldCheck className="size-5" aria-hidden="true" />
        </span>
        <h2 id="decision-heading" className="mt-3 text-base font-bold text-ink">
          Draft belum diajukan
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Draft ini belum memasuki tahap persetujuan. Periksa kembali nanti
          atau buka workspace untuk melihat status terbarunya.
        </p>
        <Link
          to={`/app/group-orders/${order.id}`}
          className={buttonClassName('secondary', 'mt-4 w-full')}
        >
          Buka Workspace
        </Link>
      </section>
    )
  }

  return (
    <div className="space-y-5">
      {backLink}

      {notice && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium ${
            notice.kind === 'approved'
              ? 'border-green-200 bg-green-50 text-green-800'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {notice.kind === 'approved' ? (
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <TriangleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <header className="border-b border-line pb-7">
        <div className="flex items-center gap-2">
          <span className="flex gap-[3px]" aria-hidden="true">
            <span className="size-1.5 rounded-[1px] bg-brand" />
            <span className="size-1.5 rounded-[1px] bg-pixel-3" />
          </span>
          <p className="text-xs font-bold tracking-[0.16em] text-brand uppercase">
            Persetujuan Group Order
          </p>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-4xl leading-[1.02] tracking-[-0.01em] break-words text-ink sm:text-5xl">
            {order.orderNumber}
          </h1>
          <StatusBadge status={approval.status} />
        </div>
        <p className="mt-3 text-sm text-muted">
          Draft versi {order.draftVersion} · Dikirim{' '}
          {formatDateTime(approval.createdAt)} · Terakhir diperbarui{' '}
          {formatDateTime(order.updatedAt)}
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
        <div className="order-2 min-w-0 space-y-6 lg:order-1">
          <section
            aria-labelledby="approval-summary-heading"
            className="rounded-xl border border-line bg-surface p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="approval-summary-heading"
                className="text-base font-bold text-ink"
              >
                Ringkasan draft
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted">Status group order</span>
                <StatusBadge status={order.status} />
              </div>
            </div>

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
                <p className="mt-1 text-sm leading-relaxed text-muted">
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

            {ownItem && (
              <p className="mt-4 rounded-lg bg-brand-light/45 px-3.5 py-2.5 text-xs leading-relaxed text-brand-dark">
                Bagian Anda dihitung dari {ownItem.quantity} {unit} ×{' '}
                {formatRupiah(ownItem.unitPrice)} ={' '}
                <span className="font-bold">
                  {formatRupiah(ownItem.subtotal)}
                </span>
                . Semua peserta memakai harga unit yang sama.
              </p>
            )}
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
                Jumlah yang harus dibayar setiap UMKM bila draft
                difinalisasi.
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
            aria-labelledby="participants-heading"
            className="overflow-hidden rounded-xl border border-line bg-surface"
          >
            <div className="flex flex-col gap-1 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h2
                  id="participants-heading"
                  className="text-base font-bold text-ink"
                >
                  Status persetujuan peserta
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
              {order.approvals.map((item) => {
                const isOwn = item.id === approval.id
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {businessName(item.businessId, item.businessName)}
                        {isOwn && (
                          <span className="ml-2 inline-flex rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand-dark">
                            Anda
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {item.status === 'pending'
                          ? `Draft dikirim ${formatDateTime(item.createdAt)}`
                          : item.respondedAt
                            ? `Diputuskan ${formatDateTime(item.respondedAt)}`
                            : 'Sudah diputuskan'}
                      </p>
                      {item.status === 'rejected' && item.rejectionReason && (
                        <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-relaxed text-red-700">
                          <span className="font-semibold">
                            {isOwn ? 'Alasan Anda:' : 'Alasan penolakan:'}
                          </span>{' '}
                          {item.rejectionReason}
                        </p>
                      )}
                    </div>
                    <StatusBadge status={item.status} className="shrink-0" />
                  </li>
                )
              })}
            </ul>
          </section>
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
        open={modal === 'approve'}
        onClose={closeModal}
        title={`Setujui ${order.orderNumber}?`}
        description={`Persetujuan dicatat atas nama ${currentBusiness.name} dan tidak dapat diubah setelah disimpan.`}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeModal}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button
              onClick={() => {
                void submitDecision('approved')
              }}
              disabled={submitting}
            >
              {submitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              {submitting ? 'Menyimpan...' : 'Ya, Setujui Draft'}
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
              {ownItem && (
                <dd className="mt-0.5 text-xs text-muted">
                  {ownItem.quantity} {unit} untuk {currentBusiness.name}
                </dd>
              )}
            </div>
            <div>
              <dt className="text-xs text-muted">Supplier</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink">
                {supplierName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Bagian Anda</dt>
              <dd className="mt-0.5 text-sm font-extrabold text-brand-dark">
                {formatRupiah(ownShare)}
              </dd>
              {ownItem && (
                <dd className="mt-0.5 text-xs text-muted">
                  {ownItem.quantity} {unit} ×{' '}
                  {formatRupiah(ownItem.unitPrice)}
                </dd>
              )}
            </div>
            <div>
              <dt className="text-xs text-muted">Total pembelian</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink">
                {formatRupiah(order.totalAmount)}
              </dd>
              <dd className="mt-0.5 text-xs text-muted">
                {order.totalQuantity} {unit} · {order.approvals.length}{' '}
                peserta
              </dd>
            </div>
          </dl>

          <p className="text-sm leading-relaxed text-muted">
            {allOthersApproved
              ? 'Semua peserta lain sudah menyetujui. Setelah Anda menyetujui, group order berstatus Disetujui dan siap difinalisasi.'
              : 'Setelah Anda menyetujui, masih ada peserta lain yang perlu memberi keputusan sebelum pesanan dapat difinalisasi.'}
          </p>

          {actionError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              <CircleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{actionError}</span>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={modal === 'reject'}
        onClose={closeModal}
        title={`Tolak ${order.orderNumber}?`}
        description="Group order akan berstatus Ditolak dan tidak dapat difinalisasi."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeModal}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button
              variant="danger-solid"
              onClick={() => {
                void submitDecision('rejected')
              }}
              disabled={submitting}
            >
              {submitting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <XCircle className="size-4" aria-hidden="true" />
              )}
              {submitting ? 'Menyimpan...' : 'Tolak Draft'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-muted">
            Tuliskan alasan penolakan agar peserta lain memahami apa yang perlu
            diperbaiki. Alasan akan terlihat oleh semua peserta draft.
          </p>
          <TextareaField
            id="reject-reason"
            label="Alasan penolakan"
            required
            value={reason}
            rows={4}
            maxLength={500}
            disabled={submitting}
            placeholder="Contoh: Jumlah kebutuhan saya berubah, mohon ajukan draft baru."
            hint={`${reason.length}/500 karakter.`}
            error={reasonError}
            onChange={(event) => {
              setReason(event.target.value)
              if (reasonError) setReasonError(undefined)
              if (actionError) setActionError(null)
            }}
          />
          {actionError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              <CircleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{actionError}</span>
            </div>
          )}
        </div>
      </Modal>
    </div>
  )
}
