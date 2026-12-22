import { ClipboardPlus, Info, Plus, Search, SearchX } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageError, PageLoading } from '../../components/shared/PageState'
import { PageHeader } from '../../components/shared/PageHeader'
import { Button } from '../../components/ui/Button'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { Modal } from '../../components/ui/Modal'
import { useApiData } from '../../hooks/useApiData'
import { getErrorMessage } from '../../services/api'
import { getProduct, listProducts } from '../../services/products'
import type { Product, ProductDetail } from '../../types'
import { formatRupiah } from '../../utils/format'

const baseCategories = [
  'Gelas Plastik',
  'Tutup Gelas',
  'Paper Bag',
  'Kemasan Makanan',
]

export default function ProductsPage() {
  const loadProducts = useCallback(() => listProducts(), [])
  const {
    data: products,
    loading,
    error,
    reload,
  } = useApiData<Product[]>(loadProducts, [])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<string>('Semua')
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null,
  )

  const categoryFilters = useMemo(() => {
    const extras = Array.from(
      new Set(
        products
          .map((product) => product.category)
          .filter((item) => !baseCategories.includes(item)),
      ),
    )
    return ['Semua', ...baseCategories, ...extras]
  }, [products])

  const query = search.trim().toLowerCase()
  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      category === 'Semua' || product.category === category
    const haystack = [
      product.name,
      product.category,
      product.size,
      product.material,
      product.description,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
    return matchesCategory && (!query || haystack.includes(query))
  })

  const countFor = (item: string) =>
    item === 'Semua'
      ? products.length
      : products.filter((product) => product.category === item).length

  function resetFilters() {
    setSearch('')
    setCategory('Semua')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Katalog"
        title="Katalog Produk"
        description="Pilih produk yang bisa dibeli bersama. Harga grosir mengikuti tier jumlah dan data supplier."
        actions={
          <Link to="/app/needs/new" className={buttonClassName('primary')}>
            <ClipboardPlus className="size-4" aria-hidden="true" />
            Ajukan Kebutuhan
          </Link>
        }
      />

      {loading ? (
        <PageLoading label="Memuat katalog produk..." />
      ) : error ? (
        <PageError
          title="Gagal memuat katalog produk"
          message={getErrorMessage(
            error,
            'Katalog produk tidak dapat dimuat. Silakan coba lagi.',
          )}
          onRetry={() => {
            void reload()
          }}
        />
      ) : (
        <>
          <div className="space-y-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="w-full lg:max-w-sm">
                <label
                  htmlFor="product-search"
                  className="block text-sm font-semibold text-ink"
                >
                  Cari produk
                </label>
                <div className="relative mt-1.5">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="product-search"
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Nama, ukuran, atau bahan..."
                    className="min-h-11 w-full rounded-lg border border-line bg-surface pr-3.5 pl-10 text-base text-ink transition-colors placeholder:text-muted/70 hover:border-brand-accent/50 focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/35 focus:outline-none"
                  />
                </div>
              </div>

              <div
                role="group"
                aria-label="Filter kategori produk"
                className="flex flex-wrap gap-2"
              >
                {categoryFilters.map((item) => {
                  const active = category === item
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategory(item)}
                      className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
                        active
                          ? 'border-brand bg-brand text-white'
                          : 'border-line bg-surface text-ink hover:border-brand-accent/50 hover:bg-brand-light/50'
                      }`}
                    >
                      {item}
                      <span
                        className={`text-xs font-bold ${
                          active ? 'text-brand-light' : 'text-muted'
                        }`}
                      >
                        {countFor(item)}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <p role="status" aria-live="polite" className="text-sm text-muted">
              Menampilkan {filteredProducts.length} dari {products.length}{' '}
              produk
              {category !== 'Semua' ? ` kategori ${category}` : ''}
              {query ? ` untuk pencarian “${search.trim()}”` : ''}.
            </p>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => {
                const price = product.startingPrice
                return (
                  <article
                    key={product.id}
                    className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-brand-accent/45"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden border-b border-line bg-canvas">
                      {product.imageUrl ? (
                        <img
                          src={product.imageUrl}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs font-medium text-muted">
                          Gambar belum tersedia
                        </div>
                      )}
                      <span className="absolute top-3 left-3 rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-brand-dark">
                        {product.category}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <h2 className="text-base font-bold text-ink">
                        {product.name}
                      </h2>
                      <p className="mt-1.5 line-clamp-2 text-sm text-muted">
                        {product.description ?? 'Belum ada deskripsi produk.'}
                      </p>

                      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-4">
                        <div>
                          <dt className="text-xs text-muted">Ukuran</dt>
                          <dd className="mt-0.5 text-sm font-semibold text-ink">
                            {product.size ?? '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted">Bahan</dt>
                          <dd className="mt-0.5 text-sm font-semibold text-ink">
                            {product.material ?? '—'}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-muted">Satuan</dt>
                          <dd className="mt-0.5 text-sm font-semibold text-ink">
                            {product.unit}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 border-t border-line pt-4">
                        <p className="text-xs font-medium text-muted">
                          Harga tier terendah
                        </p>
                        <p className="mt-0.5 text-lg font-extrabold tracking-tight text-ink">
                          {price !== null
                            ? `${formatRupiah(price)} / ${product.unit}`
                            : 'Belum tersedia'}
                        </p>
                      </div>

                      <div className="mt-auto grid grid-cols-2 gap-2 pt-5">
                        <Button
                          variant="secondary"
                          className="w-full px-3"
                          onClick={() => setSelectedProductId(product.id)}
                          aria-label={`Lihat detail ${product.name}`}
                        >
                          <Info className="size-4" aria-hidden="true" />
                          Detail
                        </Button>
                        <Link
                          to={`/app/needs/new?product=${product.id}`}
                          className={buttonClassName('primary', 'w-full px-3')}
                          aria-label={`Ajukan kebutuhan ${product.name}`}
                        >
                          <Plus className="size-4" aria-hidden="true" />
                          Ajukan
                        </Link>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <EmptyState
              icon={SearchX}
              title={
                products.length === 0
                  ? 'Belum ada produk'
                  : 'Produk tidak ditemukan'
              }
              description={
                products.length === 0
                  ? 'Data produk belum tersedia di database. Silakan muat ulang halaman atau coba beberapa saat lagi.'
                  : 'Tidak ada produk yang cocok dengan pencarian atau kategori yang dipilih. Coba kata kunci lain atau tampilkan semua produk.'
              }
              action={
                products.length > 0 ? (
                  <Button variant="secondary" onClick={resetFilters}>
                    Hapus Pencarian & Filter
                  </Button>
                ) : undefined
              }
            />
          )}

          {selectedProductId && (
            <ProductDetailModal
              productId={selectedProductId}
              onClose={() => setSelectedProductId(null)}
            />
          )}
        </>
      )}
    </div>
  )
}

function ProductDetailModal({
  productId,
  onClose,
}: {
  productId: string
  onClose: () => void
}) {
  const loadDetail = useCallback(() => getProduct(productId), [productId])
  const {
    data: product,
    loading,
    error,
    reload,
  } = useApiData<ProductDetail | null>(loadDetail, null)

  return (
    <Modal
      open
      onClose={onClose}
      title={product?.name ?? 'Detail Produk'}
      description="Spesifikasi produk dan daftar harga tier dari data supplier."
      size="lg"
      footer={
        product ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Tutup
            </Button>
            <Link
              to={`/app/needs/new?product=${product.id}`}
              onClick={onClose}
              className={buttonClassName('primary')}
            >
              <ClipboardPlus className="size-4" aria-hidden="true" />
              Ajukan Kebutuhan Produk Ini
            </Link>
          </>
        ) : (
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
        )
      }
    >
      {loading ? (
        <PageLoading label="Memuat detail produk..." />
      ) : error || !product ? (
        <PageError
          title="Gagal memuat detail produk"
          message={
            error
              ? getErrorMessage(error, 'Detail produk tidak dapat dimuat.')
              : 'Detail produk tidak ditemukan.'
          }
          onRetry={() => {
            void reload()
          }}
        />
      ) : (
        <div className="space-y-5">
          <div className="mx-auto aspect-[4/3] w-full max-w-md overflow-hidden rounded-xl border border-line bg-canvas">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs font-medium text-muted">
                Gambar belum tersedia
              </div>
            )}
          </div>
          <p className="text-sm leading-relaxed text-ink">
            {product.description ?? 'Belum ada deskripsi produk.'}
          </p>

          <dl className="grid grid-cols-2 gap-4 rounded-xl border border-line bg-canvas p-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted">Kategori</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink">
                {product.category}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Ukuran</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink">
                {product.size ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Bahan</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink">
                {product.material ?? '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Satuan</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink">
                {product.unit}
              </dd>
            </div>
          </dl>

          <div>
            <h3 className="text-sm font-bold text-ink">
              Harga tier supplier
            </h3>
            {product.supplierPrices.length > 0 ? (
              <div className="mt-2.5 overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[440px] text-left text-sm">
                  <caption className="sr-only">
                    Daftar harga tier supplier untuk {product.name}
                  </caption>
                  <thead className="bg-canvas text-xs tracking-wider text-muted uppercase">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Supplier
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Rentang jumlah
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right font-semibold"
                      >
                        Harga/unit
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {product.supplierPrices.map((price) => (
                      <tr key={price.id}>
                        <td className="px-4 py-3 font-medium text-ink">
                          {price.supplierName ?? 'Supplier'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-muted">
                          {price.minQuantity}–{price.maxQuantity}{' '}
                          {product.unit}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-ink">
                          {formatRupiah(price.unitPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted">
                Belum ada data harga tier untuk produk ini.
              </p>
            )}
            <p className="mt-2 text-xs text-muted">
              Harga berasal dari data supplier di database. Perhitungan total
              dan pemilihan supplier dilakukan backend berdasarkan tier jumlah.
            </p>
          </div>
        </div>
      )}
    </Modal>
  )
}
