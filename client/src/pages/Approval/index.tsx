import {
  ArrowRight,
  Clock3,
  History,
  ShieldCheck,
} from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { StatusBadge } from '../../components/shared/StatusBadge'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { useApp } from '../../store/AppContext'
import type { Approval, GroupOrder } from '../../types'
import { formatDateTime, formatRupiah } from '../../utils/format'

interface ApprovalEntry {
  approval: Approval
  order: GroupOrder
}

export default function ApprovalsPage() {
  const {
    groupOrders,
    products,
    suppliers,
    currentBusiness,
    pendingApprovals,
  } = useApp()

  if (!currentBusiness) return null
  const businessId = currentBusiness.id

  const productOf = (id: string) =>
    products.find((product) => product.id === id)
  const supplierName = (id: string) =>
    suppliers.find((supplier) => supplier.id === id)?.name ?? 'Supplier'
  const ownShareOf = (order: GroupOrder) =>
    order.items
      .filter((item) => item.businessId === businessId)
      .reduce((sum, item) => sum + item.subtotal, 0)

  const pendingEntries: ApprovalEntry[] = pendingApprovals.flatMap(
    (approval) => {
      const order = groupOrders.find(
        (item) => item.id === approval.groupOrderId,
      )
      return order ? [{ approval, order }] : []
    },
  )

  const historyEntries: ApprovalEntry[] = groupOrders
    .flatMap((order) =>
      order.approvals
        .filter((approval) => approval.businessId === businessId)
        .map((approval) => ({ approval, order })),
    )
    .filter(
      ({ approval, order }) =>
        !(
          order.status === 'pending_approval' && approval.status === 'pending'
        ),
    )
    .sort((a, b) =>
      (b.approval.respondedAt ?? b.order.updatedAt).localeCompare(
        a.approval.respondedAt ?? a.order.updatedAt,
      ),
    )

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Kontrol Persetujuan"
        title="Persetujuan"
        description="Tinjau draft group order yang melibatkan UMKM Anda. Setujui atau tolak beserta alasannya sebelum pesanan difinalisasi."
        actions={
          <Link
            to="/app/group-orders"
            className={buttonClassName('secondary')}
          >
            Lihat Group Buying
          </Link>
        }
      />

      <section aria-labelledby="pending-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="pending-heading"
              className="text-lg font-bold tracking-tight text-ink"
            >
              Menunggu keputusan Anda
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              Draft yang membutuhkan persetujuan atau penolakan dari{' '}
              {currentBusiness.name}.
            </p>
          </div>
          <span
            className={`inline-flex min-w-8 items-center justify-center rounded-full border px-2.5 py-1 text-xs font-bold ${
              pendingEntries.length > 0
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-line bg-surface text-muted'
            }`}
          >
            {pendingEntries.length} draft
          </span>
        </div>

        {pendingEntries.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="Tidak ada draft yang menunggu keputusan"
            description="Draft group order baru akan muncul di sini saat AI Agent mencocokkan kebutuhan aktif Anda dengan UMKM lain."
            action={
              <>
                <Link
                  to="/app/procurement"
                  className={buttonClassName('primary')}
                >
                  Jalankan AI Agent
                </Link>
                <Link
                  to="/app/needs/new"
                  className={buttonClassName('secondary')}
                >
                  Ajukan Kebutuhan
                </Link>
              </>
            }
          />
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {pendingEntries.map(({ approval, order }) => {
              const product = productOf(order.productId)
              const unit = product?.unit ?? 'unit'
              const ownItem = order.items.find(
                (item) => item.businessId === businessId,
              )
              const approvedCount = order.approvals.filter(
                (item) => item.status === 'approved',
              ).length
              const remainingOthers = order.approvals.filter(
                (item) =>
                  item.id !== approval.id && item.status === 'pending',
              ).length

              return (
                <article
                  key={approval.id}
                  className="flex flex-col rounded-xl border border-line bg-surface p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-800">
                        <Clock3 className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold tracking-wider text-muted uppercase">
                          {order.orderNumber} · Diajukan{' '}
                          {formatDateTime(approval.createdAt)}
                        </p>
                        <h3 className="mt-0.5 text-base font-bold text-ink">
                          {product?.name ?? 'Produk'}
                        </h3>
                        <p className="mt-0.5 text-sm text-muted">
                          Supplier: {supplierName(order.supplierId)}
                        </p>
                      </div>
                    </div>
                    <StatusBadge
                      status={approval.status}
                      className="shrink-0"
                    />
                  </div>

                  <dl className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-line bg-canvas p-4 min-[420px]:grid-cols-3">
                    <div>
                      <dt className="text-xs text-muted">Total kebutuhan</dt>
                      <dd className="mt-0.5 text-sm font-bold text-ink">
                        {order.totalQuantity} {unit}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">
                        Total pembelian
                      </dt>
                      <dd className="mt-0.5 text-sm font-bold text-ink">
                        {formatRupiah(order.totalAmount)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Bagian Anda</dt>
                      <dd className="mt-0.5 text-sm font-extrabold text-brand-dark">
                        {formatRupiah(ownShareOf(order))}
                      </dd>
                    </div>
                  </dl>

                  <p className="mt-3 text-xs leading-relaxed text-muted">
                    {ownItem
                      ? `${ownItem.quantity} ${unit} untuk UMKM Anda · `
                      : ''}
                    {approvedCount} dari {order.approvals.length} peserta sudah
                    menyetujui
                    {remainingOthers > 0
                      ? ` · ${remainingOthers} peserta lain belum memutuskan`
                      : ''}
                    .
                  </p>

                  <div className="mt-auto flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs leading-relaxed text-muted">
                      Semua peserta harus setuju sebelum pesanan dapat
                      difinalisasi.
                    </p>
                    <Link
                      to={`/app/approvals/${approval.id}`}
                      className={buttonClassName('primary', 'shrink-0')}
                      aria-label={`Periksa draft ${order.orderNumber}`}
                    >
                      Periksa Draft
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="history-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="history-heading"
              className="text-lg font-bold tracking-tight text-ink"
            >
              Riwayat keputusan
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              Keputusan yang pernah Anda berikan beserta status group order
              saat ini.
            </p>
          </div>
          <span className="inline-flex min-w-8 items-center justify-center rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-bold text-muted">
            {historyEntries.length} keputusan
          </span>
        </div>

        {historyEntries.length === 0 ? (
          <EmptyState
            icon={History}
            title="Belum ada riwayat keputusan"
            description="Setelah Anda menyetujui atau menolak sebuah draft, keputusannya akan tercatat di sini."
          />
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {historyEntries.map(({ approval, order }) => {
              const product = productOf(order.productId)
              const unit = product?.unit ?? 'unit'
              const showOrderBadge =
                order.status === 'finalized' ||
                order.status === 'needs_revision' ||
                order.status === 'rejected' ||
                order.status === 'draft'
              const waitingOthers =
                order.status === 'pending_approval' &&
                approval.status === 'approved'

              return (
                <li
                  key={approval.id}
                  className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-start lg:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-ink">
                        {order.orderNumber} · {product?.name ?? 'Produk'}
                      </p>
                      <StatusBadge status={approval.status} />
                      {showOrderBadge && <StatusBadge status={order.status} />}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      {order.totalQuantity} {unit} · Bagian Anda{' '}
                      {formatRupiah(ownShareOf(order))} ·{' '}
                      {approval.respondedAt
                        ? `Diputuskan ${formatDateTime(approval.respondedAt)}`
                        : 'Belum ada respons'}
                      {waitingOthers ? ' · Menunggu peserta lain' : ''}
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
                    {approval.status === 'pending' && (
                      <p className="mt-1.5 text-xs leading-relaxed text-muted">
                        Group order ini sudah tidak menunggu persetujuan,
                        sehingga tidak ada keputusan yang perlu Anda berikan.
                      </p>
                    )}
                  </div>
                  <Link
                    to={`/app/approvals/${approval.id}`}
                    className={buttonClassName('secondary', 'shrink-0')}
                    aria-label={`Lihat detail persetujuan ${order.orderNumber}`}
                  >
                    Lihat Detail
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
