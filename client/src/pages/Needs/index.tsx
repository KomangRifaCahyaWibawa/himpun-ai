import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Info,
  LoaderCircle,
  Send,
} from 'lucide-react'
import { useCallback, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { PageError, PageLoading } from '../../components/shared/PageState'
import { StatusBadge } from '../../components/shared/StatusBadge'
import { Button } from '../../components/ui/Button'
import { buttonClassName } from '../../components/ui/buttonStyles'
import {
  SelectField,
  TextareaField,
  TextField,
} from '../../components/ui/FormFields'
import { useApiData } from '../../hooks/useApiData'
import { getErrorMessage } from '../../services/api'
import { createNeed, listNeeds } from '../../services/needs'
import { listProducts } from '../../services/products'
import { useApp } from '../../store/AppContext'
import type { Need, Product } from '../../types'
import { formatDate } from '../../utils/format'

interface FieldErrors {
  productId?: string
  quantity?: string
  note?: string
}

interface SavedNeedNotice {
  productName: string
  quantity: number
  unit: string
}

interface NeedsData {
  products: Product[]
  needs: Need[]
}

const emptyData: NeedsData = { products: [], needs: [] }

export default function NeedsPage() {
  const { currentBusiness } = useApp()
  const [searchParams] = useSearchParams()
  const loadData = useCallback(async () => {
    const [products, needs] = await Promise.all([
      listProducts(),
      listNeeds(),
    ])
    return { products, needs }
  }, [])
  const {
    data,
    loading,
    error,
    reload,
    setData,
  } = useApiData<NeedsData>(loadData, emptyData)

  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState<SavedNeedNotice | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const requestedProductId = searchParams.get('product') ?? ''
  const selectedProductId =
    productId ||
    (data.products.some((product) => product.id === requestedProductId)
      ? requestedProductId
      : '')
  const selectedProduct =
    data.products.find((product) => product.id === selectedProductId) ?? null

  const myNeeds = data.needs
    .filter((need) => need.businessId === currentBusiness?.id)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))

  const productOf = (id: string) =>
    data.products.find((product) => product.id === id)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const nextErrors: FieldErrors = {}
    const product = data.products.find(
      (item) => item.id === selectedProductId,
    )
    if (!product) {
      nextErrors.productId = 'Pilih produk terlebih dahulu.'
    }

    const trimmedQuantity = quantity.trim()
    let parsedQuantity = 0
    if (!trimmedQuantity) {
      nextErrors.quantity = 'Jumlah kebutuhan wajib diisi.'
    } else if (!/^\d+$/.test(trimmedQuantity)) {
      nextErrors.quantity =
        'Masukkan angka bulat tanpa titik atau koma, contoh 150.'
    } else {
      parsedQuantity = Number(trimmedQuantity)
      if (parsedQuantity < 1) {
        nextErrors.quantity = 'Jumlah minimal 1 unit.'
      } else if (parsedQuantity > 1_000_000) {
        nextErrors.quantity =
          'Jumlah maksimal 1.000.000 unit per pengajuan.'
      }
    }

    if (note.trim().length > 500) {
      nextErrors.note = 'Catatan tambahan maksimal 500 karakter.'
    }

    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0 || !product) {
      if (nextErrors.productId) {
        document.getElementById('need-product')?.focus()
      } else if (nextErrors.quantity) {
        document.getElementById('need-quantity')?.focus()
      } else if (nextErrors.note) {
        document.getElementById('need-note')?.focus()
      }
      return
    }

    setSubmitting(true)
    setSavedNotice(null)
    try {
      const created = await createNeed({
        productId: product.id,
        quantity: parsedQuantity,
        note: note.trim(),
      })
      setData((prev) => ({
        ...prev,
        needs: [
          created,
          ...prev.needs.filter((item) => item.id !== created.id),
        ],
      }))
      setSavedNotice({
        productName: created.product?.name ?? product.name,
        quantity: created.quantity,
        unit: created.specification.unit,
      })
      setQuantity('')
      setNote('')
      setErrors({})
    } catch (caught) {
      setFormError(
        getErrorMessage(
          caught,
          'Kebutuhan gagal disimpan. Silakan coba lagi.',
        ),
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Kebutuhan Pembelian"
        title="Ajukan Kebutuhan"
        description="Catat kebutuhan produk UMKM Anda. Data tersimpan di database dan akan menjadi bahan AI Agent untuk mencari peluang pembelian kolektif pada tahap berikutnya."
      />

      {loading ? (
        <PageLoading label="Memuat produk dan kebutuhan..." />
      ) : error ? (
        <PageError
          title="Gagal memuat data kebutuhan"
          message={getErrorMessage(
            error,
            'Data produk dan kebutuhan tidak dapat dimuat. Silakan coba lagi.',
          )}
          onRetry={() => {
            void reload()
          }}
        />
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="min-w-0 space-y-5">
            {savedNotice && (
              <div
                role="status"
                className="rounded-xl border border-green-200 bg-green-50 p-5"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 size-5 shrink-0 text-green-700"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-green-900">
                      Kebutuhan tersimpan
                    </p>
                    <p className="mt-1 text-sm text-green-800">
                      {savedNotice.quantity} {savedNotice.unit}{' '}
                      {savedNotice.productName} tercatat dengan status Aktif
                      dan tersimpan di database.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2.5">
                      <Link
                        to="/app/group-orders"
                        className={buttonClassName('primary')}
                      >
                        <ArrowRight className="size-4" aria-hidden="true" />
                        Lihat Group Buying
                      </Link>
                      <Link
                        to="/app/dashboard"
                        className={buttonClassName('secondary')}
                      >
                        Lihat Dashboard
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <form
              noValidate
              onSubmit={handleSubmit}
              className="space-y-5 rounded-xl border border-line bg-surface p-5 sm:p-6"
            >
              <div>
                <h2 className="text-base font-bold text-ink">
                  Detail kebutuhan
                </h2>
                <p className="mt-0.5 text-sm text-muted">
                  Isi produk dan jumlah yang dibutuhkan UMKM Anda.
                </p>
              </div>

              {data.products.length === 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  Belum ada produk yang tersedia di katalog. Kebutuhan belum
                  dapat diajukan sampai produk tersedia.
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                >
                  <CircleAlert
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{formError}</span>
                </div>
              )}

              <SelectField
                id="need-product"
                label="Produk"
                placeholder="Pilih produk"
                hint="Spesifikasi produk akan disimpan otomatis sebagai acuan pencocokan."
                options={data.products.map((product) => ({
                  value: product.id,
                  label: `${product.name} (${product.size ?? '—'}, ${product.material ?? '—'})`,
                }))}
                value={selectedProductId}
                onChange={(event) => {
                  setProductId(event.target.value)
                  if (errors.productId) {
                    setErrors((prev) => ({ ...prev, productId: undefined }))
                  }
                }}
                error={errors.productId}
                disabled={submitting}
                required
              />

              <TextField
                id="need-quantity"
                label="Jumlah kebutuhan"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                placeholder="Contoh: 150"
                hint={
                  selectedProduct
                    ? `Dalam satuan ${selectedProduct.unit}. Minimal 1, maksimal 1.000.000.`
                    : 'Masukkan jumlah dalam satuan produk.'
                }
                value={quantity}
                onChange={(event) => {
                  setQuantity(event.target.value)
                  if (errors.quantity) {
                    setErrors((prev) => ({ ...prev, quantity: undefined }))
                  }
                }}
                error={errors.quantity}
                disabled={submitting}
                required
              />

              {selectedProduct ? (
                <div className="rounded-xl border border-line bg-canvas p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold tracking-wider text-muted uppercase">
                        Spesifikasi tersimpan
                      </p>
                      <p className="mt-1 text-sm font-bold text-ink">
                        {selectedProduct.name}
                      </p>
                    </div>
                    {selectedProduct.imageUrl ? (
                      <img
                        src={selectedProduct.imageUrl}
                        alt=""
                        className="h-14 w-20 shrink-0 rounded-lg border border-line bg-surface object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-[10px] font-medium text-muted">
                        Tanpa gambar
                      </div>
                    )}
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <div>
                      <dt className="text-xs text-muted">Kategori</dt>
                      <dd className="mt-0.5 text-sm font-semibold text-ink">
                        {selectedProduct.category}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Ukuran</dt>
                      <dd className="mt-0.5 text-sm font-semibold text-ink">
                        {selectedProduct.size ?? '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Bahan</dt>
                      <dd className="mt-0.5 text-sm font-semibold text-ink">
                        {selectedProduct.material ?? '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Satuan</dt>
                      <dd className="mt-0.5 text-sm font-semibold text-ink">
                        {selectedProduct.unit}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 text-xs text-muted">
                    Spesifikasi mengikuti katalog agar pencocokan kebutuhan
                    kolektif hanya dilakukan dengan produk yang benar-benar
                    sama.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-line bg-canvas p-4 text-sm text-muted">
                  Pilih produk untuk melihat spesifikasi yang akan disimpan
                  bersama kebutuhan ini.
                </div>
              )}

              <TextareaField
                id="need-note"
                label="Catatan tambahan (opsional)"
                value={note}
                maxLength={500}
                rows={3}
                placeholder="Contoh: untuk stok gelas minuman es akhir pekan."
                hint={`${note.length}/500 karakter. Peruntukan atau waktu kebutuhan boleh dicatat di sini.`}
                onChange={(event) => {
                  setNote(event.target.value)
                  if (errors.note) {
                    setErrors((prev) => ({ ...prev, note: undefined }))
                  }
                }}
                error={errors.note}
                disabled={submitting}
              />

              <Button type="submit" className="w-full sm:w-auto" disabled={submitting}>
                {submitting ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Send className="size-4" aria-hidden="true" />
                )}
                {submitting ? 'Menyimpan kebutuhan...' : 'Kirim Kebutuhan'}
              </Button>
            </form>
          </div>

          <div className="space-y-6">
            <section
              aria-labelledby="my-needs-heading"
              className="overflow-hidden rounded-xl border border-line bg-surface"
            >
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                  <h2
                    id="my-needs-heading"
                    className="text-base font-bold text-ink"
                  >
                    Kebutuhan UMKM Anda
                  </h2>
                  <p className="mt-0.5 text-sm text-muted">
                    Status setiap kebutuhan yang pernah diajukan.
                  </p>
                </div>
                <span className="inline-flex min-w-8 items-center justify-center rounded-full border border-line bg-canvas px-2.5 py-1 text-xs font-bold text-ink">
                  {myNeeds.length}
                </span>
              </div>

              {myNeeds.length > 0 ? (
                <ul className="divide-y divide-line">
                  {myNeeds.map((need) => {
                    const product = productOf(need.productId)
                    const productName =
                      need.product?.name ?? product?.name ?? 'Produk'
                    return (
                      <li key={need.id} className="px-5 py-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-ink">
                              {productName}
                            </p>
                            <p className="mt-0.5 text-xs text-muted">
                              {need.quantity} {need.specification.unit} ·{' '}
                              {need.specification.size ?? '—'} ·{' '}
                              {need.specification.material ?? '—'}
                            </p>
                          </div>
                          <StatusBadge status={need.status} />
                        </div>
                        {need.note && (
                          <p className="mt-2 text-sm text-muted">
                            {need.note}
                          </p>
                        )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 text-xs text-muted">
                          <span>{formatDate(need.createdAt)}</span>
                          {need.groupOrderId && (
                            <Link
                              to={`/app/group-orders/${need.groupOrderId}`}
                              className="inline-flex min-h-11 items-center gap-1 font-semibold text-brand hover:underline"
                            >
                              Lihat group order
                              <ArrowRight
                                className="size-3.5"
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
                    description="Kebutuhan yang Anda simpan akan tampil di sini beserta statusnya."
                    className="border-0 bg-canvas py-8"
                  />
                </div>
              )}
            </section>

            <section
              aria-labelledby="after-submit-heading"
              className="rounded-xl border border-brand-light bg-brand-light/45 p-5"
            >
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-brand-dark">
                  <Info className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="after-submit-heading"
                    className="text-base font-bold text-ink"
                  >
                    Setelah kebutuhan dikirim
                  </h2>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-ink marker:font-bold marker:text-brand">
                    <li>Kebutuhan tersimpan di database dengan status Aktif.</li>
                    <li>
                      Pada tahap berikutnya, AI Agent akan mencocokkannya dengan
                      kebutuhan UMKM lain yang spesifikasinya sama.
                    </li>
                    <li>
                      Jika harga tier berlaku, draft group order harus disetujui
                      semua peserta sebelum difinalisasi.
                    </li>
                  </ol>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
