import { ArrowRight, ReceiptText, Search, SearchX } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { PageError, PageLoading } from '../../components/shared/PageState'
import { StatusBadge } from '../../components/shared/StatusBadge'
import { Button } from '../../components/ui/Button'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { useApiData } from '../../hooks/useApiData'
import { getErrorMessage } from '../../services/api'
import { listGroupOrders } from '../../services/orders'
import { useApp } from '../../store/AppContext'
import type { GroupOrder } from '../../types'
import { formatDate, formatRupiah } from '../../utils/format'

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

function businessNameOf(fallback?: string | null): string {
  return fallback || 'UMKM'
}

export default function OrdersPage() {
  const { currentBusiness } = useApp()
  const loadOrders = useCallback(() => listGroupOrders(), [])
  const {
    data: groupOrders,
    loading,
    error,
    reload,
  } = useApiData<GroupOrder[]>(loadOrders, [])
  const [search, setSearch] = useState('')

  const businessId = currentBusiness?.id ?? ''

  const finalizedOrders = groupOrders
    .filter(
      (order) =>
        order.status === 'finalized' &&
        order.items.some((item) => item.businessId === businessId),
    )
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))

  const ownShareOf = (order: GroupOrder) =>
    order.items
      .filter((item) => item.businessId === businessId)
      .reduce((sum, item) => sum + item.subtotal, 0)

  const query = search.trim().toLowerCase()
  const filteredOrders = finalizedOrders.filter((order) => {
    if (!query) return true
    const haystack = [
      order.orderNumber,
      productNameOfOrder(order),
      order.supplier?.name ?? '',
      ...order.items.map((item) => businessNameOf(item.businessName)),
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(query)
  })

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Riwayat"
        title="Riwayat Pesanan"
        description="Group order yang sudah difinalisasi dan disetujui semua peserta. Rincian biaya mengikuti harga supplier saat draft dibuat."
        actions={
          <Link
            to="/app/group-orders"
            className={buttonClassName('secondary')}
          >
            Buka Group Buying
          </Link>
        }
      />

      {!currentBusiness ? (
        <PageError
          title="Data usaha belum tersedia"
          message="Akun Anda belum terhubung dengan data usaha. Silakan keluar lalu masuk kembali, atau hubungi admin bila masalah berlanjut."
        />
      ) : loading ? (
        <PageLoading label="Memuat riwayat pesanan..." />
      ) : error ? (
        <PageError
          title="Gagal memuat riwayat pesanan"
          message={getErrorMessage(
            error,
            'Riwayat pesanan tidak dapat dimuat. Silakan coba lagi.',
          )}
          onRetry={() => {
            void reload()
          }}
        />
      ) : finalizedOrders.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="Belum ada pesanan selesai"
          description="Pesanan muncul di sini setelah semua peserta menyetujui draft dan group order difinalisasi di workspace."
          action={
            <>
              <Link
                to="/app/group-orders"
                className={buttonClassName('primary')}
              >
                Lihat Group Buying
              </Link>
              <Link
                to="/app/products"
                className={buttonClassName('secondary')}
              >
                Lihat Katalog Produk
              </Link>
            </>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            <div className="w-full sm:max-w-sm">
              <label
                htmlFor="order-search"
                className="block text-sm font-semibold text-ink"
              >
                Cari riwayat pesanan
              </label>
              <div className="relative mt-1.5">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  id="order-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Nomor pesanan, produk, supplier, peserta..."
                  className="min-h-11 w-full rounded-lg border border-line bg-surface pr-3.5 pl-10 text-base text-ink transition-colors placeholder:text-muted/70 hover:border-brand-accent/50 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/35 focus:outline-none"
                />
              </div>
            </div>
            <p role="status" aria-live="polite" className="text-sm text-muted">
              Menampilkan {filteredOrders.length} dari {finalizedOrders.length}{' '}
              pesanan selesai
              {query ? ` untuk pencarian “${search.trim()}”` : ''}.
            </p>
          </div>

          {filteredOrders.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Pesanan tidak ditemukan"
              description="Tidak ada riwayat pesanan yang cocok dengan kata kunci tersebut. Coba nomor pesanan, nama produk, supplier, atau nama peserta lain."
              action={
                <Button variant="secondary" onClick={() => setSearch('')}>
                  Hapus Pencarian
                </Button>
              }
            />
          ) : (
            <>
              <div className="hidden overflow-hidden rounded-xl border border-line bg-surface xl:block">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <caption className="sr-only">
                      Daftar riwayat group order yang sudah difinalisasi
                    </caption>
                    <thead className="bg-canvas text-xs tracking-wider text-muted uppercase">
                      <tr>
                        <th
                          scope="col"
                          className="px-5 py-3.5 font-semibold"
                        >
                          Pesanan
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-3.5 font-semibold"
                        >
                          Supplier
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-3.5 font-semibold"
                        >
                          Peserta
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-3.5 text-right font-semibold"
                        >
                          Bagian Anda
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-3.5 text-right font-semibold"
                        >
                          Total
                        </th>
                        <th
                          scope="col"
                          className="px-4 py-3.5 font-semibold"
                        >
                          Selesai
                        </th>
                        <th
                          scope="col"
                          className="px-5 py-3.5 text-right font-semibold"
                        >
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filteredOrders.map((order) => {
                        const unit = unitOfOrder(order)
                        const ownItem = order.items.find(
                          (item) => item.businessId === businessId,
                        )
                        const participants = order.items.map((item) =>
                          businessNameOf(item.businessName),
                        )
                        return (
                          <tr key={order.id} className="align-top">
                            <td className="px-5 py-4">
                              <p className="font-bold whitespace-nowrap text-ink">
                                {order.orderNumber}
                              </p>
                              <p className="mt-0.5 text-ink">
                                {productNameOfOrder(order)}
                              </p>
                              <p className="mt-0.5 text-xs text-muted">
                                {order.totalQuantity} {unit} ·{' '}
                                {formatRupiah(
                                  ownItem?.unitPrice ??
                                    order.items[0]?.unitPrice ??
                                    0,
                                )}
                                /{unit}
                              </p>
                              <StatusBadge
                                status={order.status}
                                className="mt-2"
                              />
                            </td>
                            <td className="px-4 py-4 text-ink">
                              {order.supplier?.name ?? 'Supplier'}
                            </td>
                            <td className="max-w-[210px] px-4 py-4">
                              <p className="font-semibold text-ink">
                                {order.items.length} UMKM
                              </p>
                              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                                {participants.join(', ')}
                              </p>
                            </td>
                            <td className="px-4 py-4 text-right font-extrabold whitespace-nowrap text-brand-dark">
                              {formatRupiah(ownShareOf(order))}
                              {ownItem && (
                                <p className="mt-0.5 text-xs font-normal text-muted">
                                  {ownItem.quantity} {unit}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-4 text-right font-semibold whitespace-nowrap text-ink">
                              {formatRupiah(order.totalAmount)}
                            </td>
                            <td className="px-4 py-4 whitespace-nowrap text-muted">
                              {formatDate(order.updatedAt)}
                            </td>
                            <td className="px-5 py-4 text-right">
                              <Link
                                to={`/app/group-orders/${order.id}`}
                                className={buttonClassName('secondary', 'px-3')}
                                aria-label={`Buka workspace ${order.orderNumber}`}
                              >
                                Workspace
                                <ArrowRight
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              </Link>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <ul className="grid gap-4 xl:hidden">
                {filteredOrders.map((order) => {
                  const unit = unitOfOrder(order)
                  const ownItem = order.items.find(
                    (item) => item.businessId === businessId,
                  )
                  return (
                    <li key={order.id}>
                      <article className="rounded-xl border border-line bg-surface p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-bold tracking-wider text-muted uppercase">
                              {order.orderNumber} · Selesai{' '}
                              {formatDate(order.updatedAt)}
                            </p>
                            <h2 className="mt-1 text-base font-bold text-ink">
                              {productNameOfOrder(order)}
                            </h2>
                            <p className="mt-0.5 text-sm text-muted">
                              Supplier: {order.supplier?.name ?? 'Supplier'}
                            </p>
                          </div>
                          <StatusBadge
                            status={order.status}
                            className="shrink-0"
                          />
                        </div>

                        <dl className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-line bg-canvas p-4 min-[420px]:grid-cols-2">
                          <div>
                            <dt className="text-xs text-muted">
                              Bagian Anda
                            </dt>
                            <dd className="mt-0.5 text-base font-extrabold text-brand-dark">
                              {formatRupiah(ownShareOf(order))}
                            </dd>
                            {ownItem && (
                              <dd className="mt-0.5 text-xs text-muted">
                                {ownItem.quantity} {unit} ×{' '}
                                {formatRupiah(ownItem.unitPrice)}
                              </dd>
                            )}
                          </div>
                          <div>
                            <dt className="text-xs text-muted">
                              Total pembelian
                            </dt>
                            <dd className="mt-0.5 text-base font-extrabold text-ink">
                              {formatRupiah(order.totalAmount)}
                            </dd>
                            <dd className="mt-0.5 text-xs text-muted">
                              {order.totalQuantity} {unit} ·{' '}
                              {order.items.length} peserta
                            </dd>
                          </div>
                        </dl>

                        <div className="mt-4">
                          <p className="text-xs font-semibold text-muted">
                            Peserta
                          </p>
                          <ul className="mt-2 flex flex-wrap gap-2">
                            {order.items.map((item) => {
                              const isOwn = item.businessId === businessId
                              return (
                                <li
                                  key={item.businessId}
                                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${
                                    isOwn
                                      ? 'border-brand-light bg-brand-light font-semibold text-brand-dark'
                                      : 'border-line bg-canvas text-ink'
                                  }`}
                                >
                                  {businessNameOf(item.businessName)}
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

                        <Link
                          to={`/app/group-orders/${order.id}`}
                          className={buttonClassName('primary', 'mt-5 w-full')}
                          aria-label={`Buka workspace ${order.orderNumber}`}
                        >
                          Buka Workspace
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                      </article>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  )
}
