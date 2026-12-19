import {
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileText,
  Plus,
  ReceiptText,
  ShieldCheck,
  Users,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { StatusBadge } from '../../components/shared/StatusBadge'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { useApp } from '../../store/AppContext'
import type { GroupOrder } from '../../types'
import {
  formatDate,
  formatDateTime,
  formatRupiah,
} from '../../utils/format'

type ActivityKind = 'need' | 'draft' | 'approved' | 'rejected' | 'finalized'

interface ActivityItem {
  id: string
  date: string
  kind: ActivityKind
  label: string
}

const activityStyles: Record<
  ActivityKind,
  { icon: LucideIcon; className: string }
> = {
  need: { icon: ClipboardList, className: 'bg-brand-light text-brand-dark' },
  draft: { icon: FileText, className: 'bg-canvas text-muted' },
  approved: { icon: CheckCircle2, className: 'bg-green-50 text-green-700' },
  rejected: { icon: XCircle, className: 'bg-red-50 text-red-700' },
  finalized: { icon: ShieldCheck, className: 'bg-brand-light text-brand-dark' },
}

export default function DashboardPage() {
  const {
    currentAccount,
    currentBusiness,
    businesses,
    products,
    needs,
    groupOrders,
    pendingApprovals,
  } = useApp()

  if (!currentBusiness || !currentAccount) return null

  const productOf = (productId: string) =>
    products.find((product) => product.id === productId)
  const businessName = (businessId: string) =>
    businesses.find((business) => business.id === businessId)?.name ?? 'UMKM'
  const ownShare = (order: GroupOrder) =>
    order.items
      .filter((item) => item.businessId === currentBusiness.id)
      .reduce((sum, item) => sum + item.subtotal, 0)

  const myNeeds = needs
    .filter((need) => need.businessId === currentBusiness.id)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  const activeNeeds = myNeeds.filter((need) => need.status === 'open')
  const activeQuantity = activeNeeds.reduce(
    (sum, need) => sum + need.quantity,
    0,
  )

  const myOrders = groupOrders.filter((order) =>
    order.items.some((item) => item.businessId === currentBusiness.id),
  )
  const activeOrders = myOrders.filter(
    (order) =>
      order.status === 'pending_approval' ||
      order.status === 'approved' ||
      order.status === 'needs_revision',
  )
  const finalizedOrders = myOrders
    .filter((order) => order.status === 'finalized')
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
  const totalSpent = finalizedOrders.reduce(
    (sum, order) => sum + ownShare(order),
    0,
  )

  const stats = [
    {
      label: 'Kebutuhan aktif',
      value: activeNeeds.length,
      description: activeNeeds.length
        ? `${activeQuantity} unit siap dicocokkan AI Agent`
        : 'Belum ada kebutuhan yang menunggu dicocokkan',
      icon: ClipboardList,
    },
    {
      label: 'Group order aktif',
      value: activeOrders.length,
      description: activeOrders.length
        ? 'Sedang berjalan bersama peserta lain'
        : 'Tidak ada proses yang sedang berjalan',
      icon: Users,
    },
    {
      label: 'Menunggu persetujuan',
      value: pendingApprovals.length,
      description: pendingApprovals.length
        ? 'Draft butuh keputusan Anda'
        : 'Tidak ada draft yang menunggu keputusan',
      icon: ShieldCheck,
    },
    {
      label: 'Riwayat pembelian',
      value: finalizedOrders.length,
      description: finalizedOrders.length
        ? `Total belanja selesai ${formatRupiah(totalSpent)}`
        : 'Belum ada pesanan yang selesai',
      icon: ReceiptText,
    },
  ]

  const activities: ActivityItem[] = []
  for (const need of myNeeds) {
    const product = productOf(need.productId)
    activities.push({
      id: `need-${need.id}`,
      date: need.createdAt,
      kind: 'need',
      label: `Anda mengajukan kebutuhan ${product?.name ?? 'produk'} sebanyak ${need.quantity} ${need.specification.unit}.`,
    })
  }
  for (const order of myOrders) {
    activities.push({
      id: `draft-${order.id}`,
      date: order.createdAt,
      kind: 'draft',
      label: `Draft ${order.orderNumber} dibuat dan menunggu persetujuan peserta.`,
    })
    for (const approval of order.approvals) {
      if (approval.status === 'pending' || !approval.respondedAt) continue
      const name = businessName(approval.businessId)
      activities.push({
        id: `approval-${approval.id}`,
        date: approval.respondedAt,
        kind: approval.status === 'approved' ? 'approved' : 'rejected',
        label:
          approval.status === 'approved'
            ? `${name} menyetujui draft ${order.orderNumber}.`
            : `${name} menolak draft ${order.orderNumber}${
                approval.rejectionReason
                  ? `: ${approval.rejectionReason}`
                  : '.'
              }`,
      })
    }
    if (order.status === 'finalized') {
      activities.push({
        id: `finalized-${order.id}`,
        date: order.updatedAt,
        kind: 'finalized',
        label: `Group order ${order.orderNumber} difinalisasi dan tercatat di riwayat pembelian.`,
      })
    }
  }
  const recentActivities = activities
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .slice(0, 6)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Dashboard UMKM"
        title={currentBusiness.name}
        description={`Halo, ${currentAccount.fullName.split(' ')[0]}. Pantau kebutuhan, group order, dan persetujuan ${currentBusiness.name} di satu tempat.`}
        actions={
          <>
            <Link
              to="/app/procurement"
              className={buttonClassName('secondary')}
            >
              <Bot className="size-4" aria-hidden="true" />
              Jalankan AI Agent
            </Link>
            <Link to="/app/needs/new" className={buttonClassName('primary')}>
              <Plus className="size-4" aria-hidden="true" />
              Ajukan Kebutuhan
            </Link>
          </>
        }
      />

      {pendingApprovals.length > 0 && (
        <section
          aria-labelledby="pending-approval-heading"
          className="rounded-xl border border-amber-200 bg-amber-50 p-5"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <Clock3 className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2
                id="pending-approval-heading"
                className="text-base font-bold text-amber-950"
              >
                {pendingApprovals.length} draft menunggu persetujuan Anda
              </h2>
              <p className="mt-1 text-sm text-amber-900">
                Periksa rincian dan berikan keputusan agar group order dapat
                dilanjutkan.
              </p>
              <ul className="mt-4 space-y-2.5">
                {pendingApprovals.map((approval) => {
                  const order = groupOrders.find(
                    (item) => item.id === approval.groupOrderId,
                  )
                  if (!order) return null
                  const product = productOf(order.productId)
                  const ownItem = order.items.find(
                    (item) => item.businessId === currentBusiness.id,
                  )
                  return (
                    <li
                      key={approval.id}
                      className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-surface p-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink">
                          {order.orderNumber} · {product?.name ?? 'Produk'}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {order.totalQuantity} {product?.unit ?? 'unit'} total
                          · Bagian Anda {formatRupiah(ownItem?.subtotal ?? 0)}{' '}
                          · Diajukan {formatDate(order.createdAt)}
                        </p>
                      </div>
                      <Link
                        to={`/app/approvals/${approval.id}`}
                        className={buttonClassName('primary', 'shrink-0')}
                      >
                        Periksa Draft
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </section>
      )}

      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-line bg-surface p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <dt className="text-sm font-semibold text-muted">
                  {stat.label}
                </dt>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
              </div>
              <dd className="mt-3 text-3xl font-extrabold tracking-tight text-ink">
                {stat.value}
              </dd>
              <dd className="mt-1 text-sm text-muted">{stat.description}</dd>
            </div>
          )
        })}
      </dl>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <div className="min-w-0 space-y-6">
          <section
            aria-labelledby="recent-needs-heading"
            className="overflow-hidden rounded-xl border border-line bg-surface"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2
                  id="recent-needs-heading"
                  className="text-base font-bold text-ink"
                >
                  Kebutuhan terbaru
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  Kebutuhan yang diajukan untuk {currentBusiness.name}.
                </p>
              </div>
              <Link
                to="/app/needs/new"
                className={buttonClassName('secondary', 'shrink-0')}
              >
                <Plus className="size-4" aria-hidden="true" />
                Tambah
              </Link>
            </div>

            {myNeeds.length > 0 ? (
              <ul className="divide-y divide-line">
                {myNeeds.slice(0, 4).map((need) => {
                  const product = productOf(need.productId)
                  return (
                    <li
                      key={need.id}
                      className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {product?.name ?? 'Produk'}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {need.quantity} {need.specification.unit} ·{' '}
                          {need.specification.size} ·{' '}
                          {need.specification.material} ·{' '}
                          {formatDate(need.createdAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <StatusBadge status={need.status} />
                        {need.groupOrderId && (
                          <Link
                            to={`/app/group-orders/${need.groupOrderId}`}
                            className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-brand transition-colors hover:bg-brand-light"
                          >
                            Lihat draft
                            <ArrowRight
                              className="size-4"
                              aria-hidden="true"
                            />
                          </Link>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="p-5">
                <EmptyState
                  icon={ClipboardList}
                  title="Belum ada kebutuhan"
                  description="Ajukan kebutuhan produk pertama Anda agar AI Agent dapat mencocokkannya dengan UMKM lain."
                  action={
                    <Link
                      to="/app/needs/new"
                      className={buttonClassName('primary')}
                    >
                      Ajukan Kebutuhan
                    </Link>
                  }
                  className="border-0 bg-canvas py-8"
                />
              </div>
            )}
          </section>

          <section
            aria-labelledby="purchase-history-heading"
            className="overflow-hidden rounded-xl border border-line bg-surface"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2
                  id="purchase-history-heading"
                  className="text-base font-bold text-ink"
                >
                  Riwayat pembelian
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  Group order yang sudah selesai dan tercatat.
                </p>
              </div>
              <Link
                to="/app/orders"
                className={buttonClassName('secondary', 'shrink-0')}
              >
                Semua riwayat
              </Link>
            </div>

            {finalizedOrders.length > 0 ? (
              <ul className="divide-y divide-line">
                {finalizedOrders.slice(0, 3).map((order) => {
                  const product = productOf(order.productId)
                  return (
                    <li
                      key={order.id}
                      className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {order.orderNumber} · {product?.name ?? 'Produk'}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {formatDate(order.updatedAt)} · Bagian Anda{' '}
                          {formatRupiah(ownShare(order))} dari{' '}
                          {formatRupiah(order.totalAmount)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge status={order.status} />
                        <Link
                          to={`/app/group-orders/${order.id}`}
                          className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-brand transition-colors hover:bg-brand-light"
                        >
                          Lihat
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="p-5">
                <EmptyState
                  icon={ReceiptText}
                  title="Belum ada pembelian selesai"
                  description="Pesanan akan muncul di sini setelah semua peserta menyetujui draft dan group order difinalisasi."
                  action={
                    <Link
                      to="/app/products"
                      className={buttonClassName('secondary')}
                    >
                      Lihat Katalog Produk
                    </Link>
                  }
                  className="border-0 bg-canvas py-8"
                />
              </div>
            )}
          </section>
        </div>

        <section
          aria-labelledby="activity-heading"
          className="h-fit overflow-hidden rounded-xl border border-line bg-surface"
        >
          <div className="border-b border-line px-5 py-4">
            <h2 id="activity-heading" className="text-base font-bold text-ink">
              Aktivitas terbaru
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              Jejak kebutuhan, draft, dan keputusan peserta.
            </p>
          </div>

          {recentActivities.length > 0 ? (
            <ol className="divide-y divide-line">
              {recentActivities.map((activity) => {
                const style = activityStyles[activity.kind]
                const Icon = style.icon
                return (
                  <li key={activity.id} className="flex gap-3 px-5 py-3.5">
                    <span
                      className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full ${style.className}`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm leading-relaxed text-ink">
                        {activity.label}
                      </p>
                      <time
                        dateTime={activity.date}
                        className="mt-1 block text-xs text-muted"
                      >
                        {formatDateTime(activity.date)}
                      </time>
                    </div>
                  </li>
                )
              })}
            </ol>
          ) : (
            <div className="p-5">
              <EmptyState
                icon={Clock3}
                title="Belum ada aktivitas"
                description="Aktivitas pengajuan kebutuhan dan persetujuan akan tercatat di sini."
                className="border-0 bg-canvas py-8"
              />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
