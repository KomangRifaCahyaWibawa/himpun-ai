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
import { useCallback, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '../../components/shared/EmptyState'
import { IncomingInvitations } from '../../components/shared/IncomingInvitations'
import { PageError, PageLoading } from '../../components/shared/PageState'
import { StatusBadge } from '../../components/shared/StatusBadge'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { useApiData } from '../../hooks/useApiData'
import { getErrorMessage } from '../../services/api'
import { listNeeds } from '../../services/needs'
import { listGroupOrders } from '../../services/orders'
import { useApp } from '../../store/AppContext'
import type {
  GroupOrder,
  InvitationAcceptResult,
  Need,
} from '../../types'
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

interface DashboardData {
  needs: Need[]
  groupOrders: GroupOrder[]
}

const emptyData: DashboardData = { needs: [], groupOrders: [] }

const activityStyles: Record<
  ActivityKind,
  { icon: LucideIcon; className: string }
> = {
  need: { icon: ClipboardList, className: 'bg-brand-light text-brand-dark' },
  draft: {
    icon: FileText,
    className: 'border border-line bg-canvas text-muted',
  },
  approved: { icon: CheckCircle2, className: 'bg-green-50 text-green-700' },
  rejected: { icon: XCircle, className: 'bg-red-50 text-red-700' },
  finalized: { icon: ShieldCheck, className: 'bg-forest text-[#86EFAC]' },
}

function productNameOfOrder(order: GroupOrder): string {
  return (
    order.items.find((item) => item.productId === order.productId)
      ?.productName ??
    order.items[0]?.productName ??
    'Produk'
  )
}

function unitOfOrder(order: GroupOrder): string {
  return (
    order.items.find((item) => item.productId === order.productId)?.unit ??
    order.items[0]?.unit ??
    'unit'
  )
}

function businessNameOfOrder(
  order: GroupOrder,
  businessId: string,
  fallback?: string | null,
): string {
  return (
    fallback ||
    order.items.find((item) => item.businessId === businessId)?.businessName ||
    order.approvals.find((approval) => approval.businessId === businessId)
      ?.businessName ||
    'UMKM'
  )
}

export default function DashboardPage() {
  const { profile, currentBusiness, refreshPendingApprovals } = useApp()
  const loadData = useCallback(async () => {
    const [needs, groupOrders] = await Promise.all([
      listNeeds(),
      listGroupOrders(),
    ])
    return { needs, groupOrders }
  }, [])
  const {
    data,
    loading,
    error,
    reload,
    setData,
  } = useApiData<DashboardData>(loadData, emptyData)

  const handleInvitationAccepted = useCallback(
    (result: InvitationAcceptResult) => {
      setData((prev) => {
        const exists = prev.groupOrders.some(
          (order) => order.id === result.order.id,
        )
        return {
          ...prev,
          groupOrders: exists
            ? prev.groupOrders.map((order) =>
                order.id === result.order.id ? result.order : order,
              )
            : [result.order, ...prev.groupOrders],
        }
      })
      void refreshPendingApprovals()
    },
    [refreshPendingApprovals, setData],
  )

  if (!currentBusiness) {
    return (
      <div className="space-y-6">
        <PageError
          title="Data usaha belum tersedia"
          message="Akun Anda belum terhubung dengan data usaha. Silakan keluar lalu masuk kembali, atau hubungi admin bila masalah berlanjut."
        />
      </div>
    )
  }

  const header = (
    <header className="flex flex-col gap-6 border-b border-line pb-7 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="flex gap-[3px]" aria-hidden="true">
            <span className="size-1.5 rounded-[1px] bg-brand" />
            <span className="size-1.5 rounded-[1px] bg-pixel-3" />
          </span>
          <p className="text-xs font-bold tracking-[0.16em] text-brand uppercase">
            Dashboard UMKM
          </p>
        </div>
        <h1 className="mt-2 font-serif text-4xl leading-[1.02] tracking-[-0.01em] break-words text-ink sm:text-5xl">
          {currentBusiness.name}
        </h1>
        <p className="mt-3 max-w-2xl text-base text-muted">
          Halo, {profile?.fullName.split(' ')[0] ?? 'Pengguna'}. Pantau
          kebutuhan, group order, dan persetujuan {currentBusiness.name} di satu
          tempat.
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
        <Link to="/app/procurement" className={buttonClassName('secondary')}>
          <Bot className="size-4" aria-hidden="true" />
          AI Procurement
        </Link>
        <Link to="/app/needs/new" className={buttonClassName('primary')}>
          <Plus className="size-4" aria-hidden="true" />
          Ajukan Kebutuhan
        </Link>
      </div>
    </header>
  )

  if (loading) {
    return (
      <div className="space-y-6">
        {header}
        <PageLoading label="Memuat data dashboard..." />
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        {header}
        <PageError
          title="Gagal memuat data dashboard"
          message={getErrorMessage(
            error,
            'Data kebutuhan dan group order tidak dapat dimuat. Silakan coba lagi.',
          )}
          onRetry={() => {
            void reload()
          }}
        />
      </div>
    )
  }

  const { needs, groupOrders } = data
  const businessId = currentBusiness.id

  const ownShare = (order: GroupOrder) =>
    order.items
      .filter((item) => item.businessId === businessId)
      .reduce((sum, item) => sum + item.subtotal, 0)

  const myNeeds = needs
    .filter((need) => need.businessId === businessId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  const activeNeeds = myNeeds.filter(
    (need) => need.status === 'open' || need.status === 'matched',
  )
  const activeQuantity = activeNeeds.reduce(
    (sum, need) => sum + need.quantity,
    0,
  )
  const draftedNeeds = myNeeds.filter((need) => need.status === 'drafted')
  const draftedQuantity = draftedNeeds.reduce(
    (sum, need) => sum + need.quantity,
    0,
  )
  const totalNeedsQuantity = activeQuantity + draftedQuantity

  const pendingApprovals = groupOrders
    .filter((order) => order.status === 'pending_approval')
    .flatMap((order) =>
      order.approvals.filter(
        (approval) =>
          approval.businessId === businessId && approval.status === 'pending',
      ),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const activeNeedGroups = new Map<
    string,
    {
      productId: string
      name: string
      unit: string
      size: string | null
      material: string | null
      quantity: number
    }
  >()
  for (const need of activeNeeds) {
    const current = activeNeedGroups.get(need.productId)
    if (current) {
      current.quantity += need.quantity
    } else {
      activeNeedGroups.set(need.productId, {
        productId: need.productId,
        name: need.product?.name ?? 'Produk',
        unit: need.specification.unit,
        size: need.specification.size,
        material: need.specification.material,
        quantity: need.quantity,
      })
    }
  }
  const activeNeedBreakdown = [...activeNeedGroups.values()].sort(
    (a, b) => b.quantity - a.quantity,
  )
  const maxActiveNeedQuantity = activeNeedBreakdown[0]?.quantity ?? 0

  const myOrders = groupOrders.filter((order) =>
    order.items.some((item) => item.businessId === businessId),
  )
  const activeOrders = myOrders.filter(
    (order) =>
      order.status === 'pending_approval' ||
      order.status === 'approved' ||
      order.status === 'needs_revision',
  )
  const runningOrders = [...activeOrders].sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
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
        ? `${activeQuantity} unit siap dicocokkan dengan kebutuhan UMKM lain`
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
  const featuredStat = stats[0]
  const secondaryStats = stats.slice(1)
  const FeaturedStatIcon = featuredStat.icon

  const activities: ActivityItem[] = []
  for (const need of myNeeds) {
    activities.push({
      id: `need-${need.id}`,
      date: need.createdAt,
      kind: 'need',
      label: `Anda mengajukan kebutuhan ${need.product?.name ?? 'produk'} sebanyak ${need.quantity} ${need.specification.unit}.`,
    })
  }
  for (const order of myOrders) {
    activities.push({
      id: `draft-${order.id}`,
      date: order.createdAt,
      kind: 'draft',
      label:
        order.status === 'pending_approval'
          ? `Group order ${order.orderNumber} dibuat dan menunggu persetujuan peserta.`
          : `Group order ${order.orderNumber} dibuat.`,
    })
    for (const approval of order.approvals) {
      if (approval.status === 'pending' || !approval.respondedAt) continue
      const name = businessNameOfOrder(
        order,
        approval.businessId,
        approval.businessName,
      )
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
      {header}

      {pendingApprovals.length > 0 && (
        <section
          aria-labelledby="pending-approval-heading"
          className="rounded-2xl border border-amber-200 bg-amber-50/90 p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Clock3 className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold tracking-[0.14em] text-amber-800 uppercase">
                Butuh keputusan
              </p>
              <h2
                id="pending-approval-heading"
                className="mt-1 font-serif text-2xl leading-tight text-amber-950"
              >
                {pendingApprovals.length} group order menunggu persetujuan Anda
              </h2>
              <p className="mt-1.5 text-sm text-amber-900">
                Periksa rincian dan berikan keputusan agar group order dapat
                dilanjutkan.
              </p>
              <ul className="mt-4 space-y-2.5">
                {pendingApprovals.map((approval) => {
                  const order = groupOrders.find(
                    (item) => item.id === approval.groupOrderId,
                  )
                  if (!order) return null
                  const ownItem = order.items.find(
                    (item) => item.businessId === businessId,
                  )
                  return (
                    <li
                      key={approval.id}
                      className="flex flex-col gap-3 rounded-xl border border-amber-200/80 bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink">
                          {order.orderNumber} · {productNameOfOrder(order)}
                        </p>
                        <p className="mt-1 text-xs text-muted tabular-nums">
                          {order.totalQuantity} {unitOfOrder(order)} total ·
                          Bagian Anda {formatRupiah(ownItem?.subtotal ?? 0)} ·
                          Diajukan {formatDate(order.createdAt)}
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

      <IncomingInvitations onAccepted={handleInvitationAccepted} />

      <section
        aria-label="Ringkasan metrik"
        className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.15fr)]"
      >
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-forest p-5 text-white sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-emerald-100/75 uppercase">
                <span
                  className="size-1.5 shrink-0 rounded-[1px] bg-[#86EFAC]"
                  aria-hidden="true"
                />
                {featuredStat.label}
              </p>
              <p className="mt-4 flex items-end gap-2">
                <span className="text-5xl leading-none font-extrabold tracking-tight text-white tabular-nums">
                  {featuredStat.value}
                </span>
                <span className="pb-1 text-sm font-medium text-emerald-100/70">
                  kebutuhan
                </span>
              </p>
            </div>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#86EFAC]">
              <FeaturedStatIcon className="size-5" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-emerald-50/80">
            {featuredStat.description}
          </p>
        </div>

        <dl className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {secondaryStats.map((stat) => {
            const Icon = stat.icon
            return (
              <div
                key={stat.label}
                className="flex items-center gap-3.5 px-4 py-4 sm:px-5"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <dt className="text-sm font-semibold text-ink">
                    {stat.label}
                  </dt>
                  <dd className="mt-0.5 text-sm text-muted">
                    {stat.description}
                  </dd>
                </div>
                <dd className="shrink-0 text-2xl font-extrabold tracking-tight text-ink tabular-nums">
                  {stat.value}
                </dd>
              </div>
            )
          })}
        </dl>
      </section>

      <section
        aria-labelledby="procurement-overview-heading"
        className="overflow-hidden rounded-2xl border border-line bg-surface"
      >
        <div className="border-b border-line px-5 py-5 sm:px-6">
          <h2
            id="procurement-overview-heading"
            className="font-serif text-2xl leading-tight text-ink"
          >
            Ringkasan pengadaan
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Group order yang sedang berjalan dan sebaran kebutuhan{' '}
            {currentBusiness.name}.
          </p>
        </div>

        <div className="grid xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <div className="min-w-0 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-ink">
                Group order aktif
              </h3>
              <span className="text-xs font-semibold text-muted tabular-nums">
                {runningOrders.length} berjalan
              </span>
            </div>

            {runningOrders.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {runningOrders.map((order) => {
                  const unit = unitOfOrder(order)
                  const approvedCount = order.approvals.filter(
                    (approval) => approval.status === 'approved',
                  ).length
                  return (
                    <li
                      key={order.id}
                      className="rounded-xl border border-line bg-canvas/70 p-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold tracking-wide text-muted tabular-nums">
                            {order.orderNumber}
                          </p>
                          <p className="mt-0.5 font-semibold break-words text-ink">
                            {productNameOfOrder(order)}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">
                            Supplier:{' '}
                            {order.supplier?.name ?? 'Supplier'}
                          </p>
                        </div>
                        <StatusBadge
                          status={order.status}
                          className="self-start"
                        />
                      </div>

                      <dl className="mt-4 grid grid-cols-1 gap-3 border-y border-line py-3 sm:grid-cols-3">
                        <div>
                          <dt className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                            Total kebutuhan
                          </dt>
                          <dd className="mt-0.5 text-sm font-bold text-ink tabular-nums">
                            {order.totalQuantity} {unit}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                            Nilai kolektif
                          </dt>
                          <dd className="mt-0.5 text-sm font-bold whitespace-nowrap text-ink tabular-nums">
                            {formatRupiah(order.totalAmount)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[11px] font-semibold tracking-wide text-muted uppercase">
                            Bagian Anda
                          </dt>
                          <dd className="mt-0.5 text-sm font-bold whitespace-nowrap text-brand-dark tabular-nums">
                            {formatRupiah(ownShare(order))}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                        <p className="text-xs font-semibold text-ink">
                          Persetujuan peserta
                        </p>
                        <p className="text-xs font-semibold text-muted tabular-nums">
                          {approvedCount} dari {order.approvals.length}{' '}
                          menyetujui
                        </p>
                      </div>
                      <div
                        className="mt-2 flex items-center gap-1.5"
                        aria-hidden="true"
                      >
                        {order.approvals.map((approval) => (
                          <span
                            key={approval.id}
                            className={`size-3.5 rounded-[1px] ${
                              approval.status === 'approved'
                                ? 'bg-brand'
                                : approval.status === 'rejected'
                                  ? 'bg-danger'
                                  : 'bg-amber-300'
                            }`}
                          />
                        ))}
                      </div>

                      <ul className="mt-3 space-y-2">
                        {order.approvals.map((approval) => {
                          const item = order.items.find(
                            (entry) =>
                              entry.businessId === approval.businessId,
                          )
                          const isOwn = approval.businessId === businessId
                          return (
                            <li
                              key={approval.id}
                              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs"
                            >
                              <span className="min-w-0 font-semibold text-ink">
                                <span className="break-words">
                                  {businessNameOfOrder(
                                    order,
                                    approval.businessId,
                                    approval.businessName,
                                  )}
                                </span>
                                {isOwn && (
                                  <span className="ml-1.5 text-[10px] font-bold tracking-[0.12em] text-brand uppercase">
                                    Anda
                                  </span>
                                )}
                              </span>
                              <span className="flex shrink-0 items-center gap-2.5">
                                {item && (
                                  <span className="text-muted tabular-nums">
                                    {item.quantity} {unit} ·{' '}
                                    {formatRupiah(item.subtotal)}
                                  </span>
                                )}
                                <StatusBadge status={approval.status} />
                              </span>
                            </li>
                          )
                        })}
                      </ul>

                      <div className="mt-3 flex justify-end border-t border-line pt-2.5">
                        <Link
                          to={`/app/group-orders/${order.id}`}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-brand transition-colors hover:bg-brand-light"
                        >
                          Buka group order
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-dashed border-line bg-canvas px-4 py-5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
                  <Users className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">
                    Belum ada group order aktif
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    Group order yang menunggu persetujuan atau sedang berjalan
                    akan tampil di sini.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="min-w-0 border-t border-line p-5 sm:p-6 xl:border-t-0 xl:border-l">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-ink">Peta kebutuhan</h3>
              <span className="text-xs font-semibold text-muted tabular-nums">
                {myNeeds.length} pengajuan
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              Sebaran jumlah kebutuhan Anda menurut status dan produk.
            </p>

            {totalNeedsQuantity > 0 ? (
              <>
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                    <span
                      className="size-2 rounded-[1px] bg-brand"
                      aria-hidden="true"
                    />
                    Aktif
                    <span className="font-normal text-muted tabular-nums">
                      {activeQuantity} unit
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                    <span
                      className="size-2 rounded-[1px] bg-[#86EFAC]"
                      aria-hidden="true"
                    />
                    Dalam draft
                    <span className="font-normal text-muted tabular-nums">
                      {draftedQuantity} unit
                    </span>
                  </span>
                </div>
                <div
                  className="dash-bar mt-2.5 flex h-2.5 w-full overflow-hidden rounded-[2px] bg-canvas"
                  aria-hidden="true"
                >
                  {activeQuantity > 0 && (
                    <span
                      className="h-full bg-brand"
                      style={{
                        width: `${(activeQuantity / totalNeedsQuantity) * 100}%`,
                      }}
                    />
                  )}
                  {draftedQuantity > 0 && (
                    <span
                      className="h-full bg-[#86EFAC]"
                      style={{
                        width: `${(draftedQuantity / totalNeedsQuantity) * 100}%`,
                      }}
                    />
                  )}
                </div>

                {activeNeedBreakdown.length > 0 ? (
                  <div className="mt-5">
                    <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">
                      Kebutuhan aktif per produk
                    </p>
                    <ul className="mt-3 space-y-3.5">
                      {activeNeedBreakdown.map((group, index) => (
                        <li key={group.productId}>
                          <div className="flex items-baseline justify-between gap-3 text-xs">
                            <span className="min-w-0 font-semibold text-ink">
                              <span className="break-words">{group.name}</span>
                              <span className="mt-0.5 block text-[11px] font-normal text-muted">
                                {group.size ?? '—'} · {group.material ?? '—'}
                              </span>
                            </span>
                            <span className="shrink-0 font-semibold whitespace-nowrap text-ink tabular-nums">
                              {group.quantity} {group.unit}
                            </span>
                          </div>
                          <div
                            className="mt-1.5 h-2 w-full overflow-hidden rounded-[2px] bg-canvas"
                            aria-hidden="true"
                          >
                            <div
                              className="dash-bar h-full rounded-[2px] bg-brand"
                              style={
                                {
                                  width: `${(group.quantity / maxActiveNeedQuantity) * 100}%`,
                                  '--bar-order': index,
                                } as CSSProperties
                              }
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="mt-4 rounded-xl border border-dashed border-line bg-canvas px-4 py-3.5 text-xs text-muted">
                    Semua kebutuhan sedang berada dalam draft group order.
                  </p>
                )}
              </>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-line bg-canvas px-4 py-6 text-center">
                <p className="text-sm font-semibold text-ink">
                  Belum ada data kebutuhan
                </p>
                <p className="mt-1 text-xs text-muted">
                  Ajukan kebutuhan pertama untuk melihat sebarannya di sini.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
        <div className="min-w-0 space-y-6">
          <section
            aria-labelledby="recent-needs-heading"
            className="overflow-hidden rounded-2xl border border-line bg-surface"
          >
            <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="min-w-0">
                <h2
                  id="recent-needs-heading"
                  className="font-serif text-2xl leading-tight text-ink"
                >
                  Kebutuhan terbaru
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Kebutuhan yang diajukan untuk {currentBusiness.name}.
                </p>
              </div>
              <Link
                to="/app/needs/new"
                className={buttonClassName(
                  'secondary',
                  'shrink-0 self-start sm:self-auto',
                )}
              >
                <Plus className="size-4" aria-hidden="true" />
                Tambah
              </Link>
            </div>

            {myNeeds.length > 0 ? (
              <ul className="divide-y divide-line">
                {myNeeds.slice(0, 4).map((need) => (
                  <li
                    key={need.id}
                    className="flex flex-col gap-2.5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {need.product?.name ?? 'Produk'}
                      </p>
                      <p className="mt-0.5 text-xs text-muted tabular-nums">
                        {need.quantity} {need.specification.unit} ·{' '}
                        {need.specification.size ?? '—'} ·{' '}
                        {need.specification.material ?? '—'} ·{' '}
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
                ))}
              </ul>
            ) : (
              <div className="p-5 sm:p-6">
                <EmptyState
                  icon={ClipboardList}
                  title="Belum ada kebutuhan"
                  description="Ajukan kebutuhan produk pertama Anda untuk mulai mengumpulkan kebutuhan pembelian UMKM."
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
            className="overflow-hidden rounded-2xl border border-line bg-surface"
          >
            <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="min-w-0">
                <h2
                  id="purchase-history-heading"
                  className="font-serif text-2xl leading-tight text-ink"
                >
                  Riwayat pembelian
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Group order yang sudah selesai dan tercatat.
                </p>
              </div>
              <Link
                to="/app/orders"
                className={buttonClassName(
                  'secondary',
                  'shrink-0 self-start sm:self-auto',
                )}
              >
                Semua riwayat
              </Link>
            </div>

            {finalizedOrders.length > 0 ? (
              <ul className="divide-y divide-line">
                {finalizedOrders.slice(0, 3).map((order) => (
                  <li
                    key={order.id}
                    className="flex flex-col gap-2.5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {order.orderNumber} · {productNameOfOrder(order)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted tabular-nums">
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
                ))}
              </ul>
            ) : (
              <div className="p-5 sm:p-6">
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
          className="h-fit overflow-hidden rounded-2xl border border-line bg-surface"
        >
          <div className="border-b border-line px-5 py-4 sm:px-6">
            <h2
              id="activity-heading"
              className="font-serif text-2xl leading-tight text-ink"
            >
              Aktivitas terbaru
            </h2>
            <p className="mt-1 text-sm text-muted">
              Jejak kebutuhan, draft, dan keputusan peserta.
            </p>
          </div>

          {recentActivities.length > 0 ? (
            <ol className="px-5 py-2 sm:px-6">
              {recentActivities.map((activity, index) => {
                const style = activityStyles[activity.kind]
                const Icon = style.icon
                return (
                  <li
                    key={activity.id}
                    className="relative flex gap-3.5 py-3.5"
                  >
                    {index < recentActivities.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute top-12 -bottom-4 left-[17.5px] w-px bg-line"
                      />
                    )}
                    <span
                      className={`relative z-10 flex size-9 shrink-0 items-center justify-center rounded-lg ${style.className}`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className="text-sm leading-relaxed text-ink">
                        {activity.label}
                      </p>
                      <time
                        dateTime={activity.date}
                        className="mt-1 block text-xs text-muted tabular-nums"
                      >
                        {formatDateTime(activity.date)}
                      </time>
                    </div>
                  </li>
                )
              })}
            </ol>
          ) : (
            <div className="p-5 sm:p-6">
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
