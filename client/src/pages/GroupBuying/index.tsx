import { ArrowRight, Bot, SearchX, Users, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { StatusBadge } from '../../components/shared/StatusBadge'
import { Button } from '../../components/ui/Button'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { useApp } from '../../store/AppContext'
import { formatDate, formatRupiah } from '../../utils/format'

type OrderFilter = 'all' | 'active' | 'finalized'

const filters: Array<{ value: OrderFilter; label: string }> = [
  { value: 'all', label: 'Semua' },
  { value: 'active', label: 'Berjalan' },
  { value: 'finalized', label: 'Selesai' },
]

export default function GroupBuyingPage() {
  const { groupOrders, products, suppliers, businesses, currentBusiness } =
    useApp()
  const [filter, setFilter] = useState<OrderFilter>('all')

  const currentBusinessId = currentBusiness?.id
  const myOrders = groupOrders
    .filter(
      (order) =>
        order.items.some((item) => item.businessId === currentBusinessId) ||
        order.approvals.some(
          (approval) => approval.businessId === currentBusinessId,
        ),
    )
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))

  const countFor = (value: OrderFilter) => {
    if (value === 'all') return myOrders.length
    if (value === 'active') {
      return myOrders.filter((order) => order.status !== 'finalized').length
    }
    return myOrders.filter((order) => order.status === 'finalized').length
  }

  const filteredOrders = myOrders.filter((order) => {
    if (filter === 'all') return true
    if (filter === 'finalized') return order.status === 'finalized'
    return order.status !== 'finalized'
  })

  const productOf = (id: string) =>
    products.find((product) => product.id === id)
  const supplierName = (id: string) =>
    suppliers.find((supplier) => supplier.id === id)?.name ?? 'Supplier'
  const businessName = (id: string) =>
    businesses.find((business) => business.id === id)?.name ?? 'UMKM'

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ruang Kerja Kolektif"
        title="Group Buying"
        description="Pantau draft dan group order yang melibatkan UMKM Anda—dari persetujuan peserta hingga pesanan selesai."
        actions={
          <Link to="/app/procurement" className={buttonClassName('primary')}>
            <Bot className="size-4" aria-hidden="true" />
            Jalankan AI Agent
          </Link>
        }
      />

      <div
        role="group"
        aria-label="Filter status group order"
        className="flex flex-wrap gap-2"
      >
        {filters.map((item) => {
          const active = filter === item.value
          return (
            <button
              key={item.value}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(item.value)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
                active
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-surface text-ink hover:border-brand-accent/50 hover:bg-brand-light/50'
              }`}
            >
              {item.label}
              <span
                className={`text-xs font-bold ${
                  active ? 'text-brand-light' : 'text-muted'
                }`}
              >
                {countFor(item.value)}
              </span>
            </button>
          )
        })}
      </div>

      {myOrders.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Belum ada group order"
          description="Group order muncul setelah AI Agent membuat draft dari kebutuhan aktif yang cocok. Mulai dengan mengajukan kebutuhan atau menjalankan Agent."
          action={
            <>
              <Link to="/app/needs/new" className={buttonClassName('primary')}>
                Ajukan Kebutuhan
              </Link>
              <Link
                to="/app/procurement"
                className={buttonClassName('secondary')}
              >
                Jalankan AI Agent
              </Link>
            </>
          }
        />
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="Tidak ada group order di filter ini"
          description="Belum ada group order dengan status tersebut. Pilih filter lain untuk melihat proses yang berjalan atau yang sudah selesai."
          action={
            <Button variant="secondary" onClick={() => setFilter('all')}>
              Tampilkan Semua
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {filteredOrders.map((order) => {
            const product = productOf(order.productId)
            const unit = product?.unit ?? 'unit'
            const approvedCount = order.approvals.filter(
              (approval) => approval.status === 'approved',
            ).length
            const totalApprovals = order.approvals.length
            const rejectedApproval = order.approvals.find(
              (approval) => approval.status === 'rejected',
            )
            const ownSubtotal = order.items
              .filter((item) => item.businessId === currentBusinessId)
              .reduce((sum, item) => sum + item.subtotal, 0)
            const unitPrice = order.items[0]?.unitPrice ?? 0
            const progressPercent =
              totalApprovals > 0
                ? (approvedCount / totalApprovals) * 100
                : 0

            return (
              <article
                key={order.id}
                className="flex flex-col rounded-xl border border-line bg-surface p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-bold tracking-wider text-muted uppercase">
                      {order.orderNumber}
                      <span className="mx-1.5 font-normal">·</span>
                      <span className="font-medium normal-case">
                        Diperbarui {formatDate(order.updatedAt)}
                      </span>
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-ink">
                      {product?.name ?? 'Produk'}
                    </h2>
                    <p className="mt-0.5 text-sm text-muted">
                      Supplier: {supplierName(order.supplierId)}
                    </p>
                  </div>
                  <StatusBadge status={order.status} className="shrink-0" />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-line bg-canvas p-4">
                  <div>
                    <dt className="text-xs text-muted">Total kebutuhan</dt>
                    <dd className="mt-0.5 text-sm font-bold text-ink">
                      {order.totalQuantity} {unit}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Harga per unit</dt>
                    <dd className="mt-0.5 text-sm font-bold text-ink">
                      {formatRupiah(unitPrice)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Total pembelian</dt>
                    <dd className="mt-0.5 text-sm font-extrabold text-brand-dark">
                      {formatRupiah(order.totalAmount)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted">Bagian Anda</dt>
                    <dd className="mt-0.5 text-sm font-bold text-ink">
                      {formatRupiah(ownSubtotal)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4">
                  <p className="text-xs font-semibold text-muted">
                    Peserta ({order.items.length} UMKM)
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {order.items.map((item) => {
                      const isOwn = item.businessId === currentBusinessId
                      return (
                        <li
                          key={item.businessId}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
                            isOwn
                              ? 'border-brand-light bg-brand-light font-semibold text-brand-dark'
                              : 'border-line bg-canvas text-ink'
                          }`}
                        >
                          {businessName(item.businessId)}
                          {isOwn && (
                            <span className="text-[10px] font-bold tracking-wide uppercase">
                              Anda
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>

                <div className="mt-4 border-t border-line pt-4">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-muted">
                      Persetujuan peserta
                    </span>
                    <span className="font-semibold text-ink">
                      {approvedCount} dari {totalApprovals} menyetujui
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`Persetujuan peserta ${order.orderNumber}`}
                    aria-valuemin={0}
                    aria-valuemax={totalApprovals}
                    aria-valuenow={approvedCount}
                    className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-canvas"
                  >
                    <div
                      className={`h-full rounded-full ${
                        rejectedApproval
                          ? 'bg-danger'
                          : order.status === 'finalized' ||
                              order.status === 'approved'
                            ? 'bg-brand'
                            : 'bg-brand-accent'
                      }`}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  {rejectedApproval && (
                    <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-relaxed text-red-700">
                      <XCircle
                        className="mt-0.5 size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        Ditolak oleh{' '}
                        {businessName(rejectedApproval.businessId)}:{' '}
                        {rejectedApproval.rejectionReason ??
                          'tanpa alasan tercatat.'}
                      </span>
                    </p>
                  )}
                </div>

                <div className="mt-auto flex justify-end pt-5">
                  <Link
                    to={`/app/group-orders/${order.id}`}
                    className={buttonClassName('primary')}
                    aria-label={`Buka workspace ${order.orderNumber} ${product?.name ?? ''}`}
                  >
                    Buka Workspace
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
