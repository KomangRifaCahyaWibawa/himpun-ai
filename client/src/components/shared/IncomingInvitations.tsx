import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  LoaderCircle,
  Users,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useApiData } from '../../hooks/useApiData'
import { ApiError, getErrorMessage } from '../../services/api'
import {
  acceptInvitation,
  declineInvitation,
  listIncomingInvitations,
} from '../../services/invitations'
import type {
  GroupOrderInvitation,
  InvitationAcceptResult,
} from '../../types'
import { formatDateTime, formatRupiah } from '../../utils/format'
import { Button } from '../ui/Button'
import { buttonClassName } from '../ui/buttonStyles'
import { TextField } from '../ui/FormFields'
import { Modal } from '../ui/Modal'
import { StatusBadge } from './StatusBadge'

interface IncomingInvitationsProps {
  onAccepted?: (result: InvitationAcceptResult) => void
}

const loadIncoming = () => listIncomingInvitations()

function unitLabel(invitation: GroupOrderInvitation): string {
  return invitation.productUnit ?? 'unit'
}

export function IncomingInvitations({
  onAccepted,
}: IncomingInvitationsProps) {
  const { data, loading, error, reload, setData } = useApiData<
    GroupOrderInvitation[]
  >(loadIncoming, [])
  const [selected, setSelected] = useState<GroupOrderInvitation | null>(null)
  const [quantity, setQuantity] = useState('')
  const [modalError, setModalError] = useState<string | null>(null)
  const [accepting, setAccepting] = useState(false)
  const [decliningId, setDecliningId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [accepted, setAccepted] = useState<InvitationAcceptResult | null>(null)

  function openAccept(invitation: GroupOrderInvitation) {
    if (accepting || invitation.groupOrderStatus === 'finalized') return
    setSelected(invitation)
    setQuantity('')
    setModalError(null)
  }

  function closeAccept() {
    if (accepting) return
    setSelected(null)
    setModalError(null)
  }

  async function handleAccept() {
    if (!selected || accepting) return
    const raw = quantity.trim()
    if (!/^[1-9][0-9]*$/.test(raw)) {
      setModalError('Jumlah kebutuhan harus bilangan bulat minimal 1.')
      return
    }
    const parsed = Number(raw)
    if (!Number.isSafeInteger(parsed) || parsed > 1_000_000) {
      setModalError('Jumlah maksimal 1.000.000 per UMKM.')
      return
    }

    setAccepting(true)
    setModalError(null)
    setActionError(null)
    try {
      const result = await acceptInvitation(selected.id, parsed)
      setData((prev) => prev.filter((item) => item.id !== selected.id))
      setAccepted(result)
      setSelected(null)
      onAccepted?.(result)
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : ''
      if (
        code === 'INVITATION_NOT_PENDING' ||
        code === 'ORDER_ALREADY_FINALIZED' ||
        code === 'ALREADY_PARTICIPANT' ||
        code === 'INVITATION_STALE_VERSION'
      ) {
        setSelected(null)
        setActionError(
          getErrorMessage(caught, 'Undangan tidak dapat diterima.'),
        )
        await reload()
      } else {
        setModalError(
          getErrorMessage(
            caught,
            'Gagal menerima undangan. Silakan coba lagi.',
          ),
        )
      }
    } finally {
      setAccepting(false)
    }
  }

  async function handleDecline(invitation: GroupOrderInvitation) {
    if (decliningId) return
    setDecliningId(invitation.id)
    setActionError(null)
    try {
      const updated = await declineInvitation(invitation.id)
      setData((prev) => prev.filter((item) => item.id !== updated.id))
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : ''
      setActionError(
        getErrorMessage(caught, 'Gagal menolak undangan. Silakan coba lagi.'),
      )
      if (code === 'INVITATION_NOT_PENDING' || code === 'INVITATION_NOT_FOUND') {
        await reload()
      }
    } finally {
      setDecliningId(null)
    }
  }

  return (
    <section
      aria-labelledby="incoming-invitations-heading"
      className="overflow-hidden rounded-2xl border border-line bg-surface"
    >
      <div className="flex flex-col gap-2 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <h2
            id="incoming-invitations-heading"
            className="font-serif text-2xl leading-tight text-ink"
          >
            Undangan Masuk
          </h2>
          <p className="mt-1 text-sm text-muted">
            UMKM lain mengundang Anda bergabung ke draft group order mereka.
          </p>
        </div>
        {!loading && !error && data.length > 0 && (
          <span className="shrink-0 text-xs font-semibold text-amber-800 tabular-nums">
            {data.length} menunggu respons
          </span>
        )}
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        {accepted && (
          <div
            role="status"
            className="flex flex-col gap-3 rounded-xl border border-green-200 bg-green-50 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 size-4 shrink-0 text-green-700"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-green-900">
                  Undangan diterima
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-green-800">
                  Anda bergabung ke {accepted.order.orderNumber} sebanyak{' '}
                  {accepted.invitation.acceptedQuantity}{' '}
                  {unitLabel(accepted.invitation)}. Draft menjadi versi{' '}
                  {accepted.order.draftVersion}; harga dihitung ulang dan semua
                  peserta perlu menyetujui ulang sebelum finalisasi.
                </p>
              </div>
            </div>
            <Link
              to={`/app/group-orders/${accepted.order.id}`}
              className={buttonClassName('primary', 'shrink-0')}
            >
              Buka Workspace
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        )}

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

        {loading ? (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-xl border border-line bg-canvas px-4 py-4 text-sm text-muted"
          >
            <LoaderCircle
              className="size-4 animate-spin text-brand"
              aria-hidden="true"
            />
            Memuat undangan masuk...
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2">
              <CircleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                {getErrorMessage(
                  error,
                  'Undangan masuk tidak dapat dimuat. Silakan coba lagi.',
                )}
              </span>
            </div>
            <Button
              variant="secondary"
              className="shrink-0 self-start sm:self-auto"
              onClick={() => {
                void reload()
              }}
            >
              Coba lagi
            </Button>
          </div>
        ) : data.length === 0 ? (
          <div className="flex items-start gap-3 rounded-xl border border-dashed border-line bg-canvas px-4 py-5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
              <Users className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">
                Belum ada undangan masuk
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted">
                Undangan dari peserta group order lain akan muncul di sini untuk
                Anda terima atau tolak.
              </p>
            </div>
          </div>
        ) : (
          <ul className="space-y-3">
            {data.map((invitation) => {
              const finalized =
                invitation.groupOrderStatus === 'finalized'
              const isDeclining = decliningId === invitation.id
              const unit = unitLabel(invitation)
              return (
                <li
                  key={invitation.id}
                  className="rounded-xl border border-line bg-canvas/70 p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold tracking-wide text-muted tabular-nums">
                        {invitation.orderNumber} · Draft versi{' '}
                        {invitation.draftVersion}
                      </p>
                      <p className="mt-0.5 font-semibold break-words text-ink">
                        {invitation.productName ?? 'Produk'}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        Diundang oleh{' '}
                        <span className="font-semibold text-ink">
                          {invitation.inviterBusinessName ?? 'UMKM lain'}
                        </span>
                        {invitation.inviterUserName
                          ? ` (${invitation.inviterUserName})`
                          : ''}{' '}
                        · {formatDateTime(invitation.createdAt)}
                      </p>
                    </div>
                    <StatusBadge
                      status={invitation.groupOrderStatus}
                      className="shrink-0 self-start"
                    />
                  </div>

                  {invitation.message && (
                    <p className="mt-3 border-l-2 border-brand-light pl-3 text-sm leading-relaxed text-ink">
                      “{invitation.message}”
                    </p>
                  )}

                  <dl className="mt-3 grid grid-cols-1 gap-2 rounded-lg border border-line bg-surface px-3.5 py-3 text-xs sm:grid-cols-3">
                    <div>
                      <dt className="text-muted">Supplier</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {invitation.supplierName ?? 'Supplier'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Harga per unit saat ini</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {invitation.unitPrice !== null
                          ? formatRupiah(invitation.unitPrice)
                          : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Total saat ini</dt>
                      <dd className="mt-0.5 font-semibold text-ink">
                        {formatRupiah(invitation.totalAmount)} ·{' '}
                        {invitation.totalQuantity} {unit}
                      </dd>
                    </div>
                  </dl>

                  {finalized && (
                    <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                      Draft ini sudah difinalisasi sehingga tidak dapat menerima
                      peserta baru. Anda masih dapat menolak undangan ini.
                    </p>
                  )}

                  <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <Button
                      variant="danger"
                      onClick={() => {
                        void handleDecline(invitation)
                      }}
                      disabled={isDeclining || accepting}
                    >
                      {isDeclining ? (
                        <LoaderCircle
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle className="size-4" aria-hidden="true" />
                      )}
                      {isDeclining ? 'Menolak...' : 'Tolak'}
                    </Button>
                    <Button
                      onClick={() => openAccept(invitation)}
                      disabled={finalized || isDeclining || accepting}
                      title={
                        finalized
                          ? 'Draft sudah difinalisasi dan tidak dapat menerima peserta baru.'
                          : undefined
                      }
                    >
                      <Check className="size-4" aria-hidden="true" />
                      Terima
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <Modal
        open={selected !== null}
        onClose={closeAccept}
        title={`Terima Undangan ${selected?.orderNumber ?? ''}`}
        description="Masukkan jumlah kebutuhan Anda. Draft akan dihitung ulang dan diajukan ulang untuk persetujuan semua peserta."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeAccept}
              disabled={accepting}
            >
              Batal
            </Button>
            <Button
              onClick={() => {
                void handleAccept()
              }}
              disabled={accepting}
            >
              {accepting ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              {accepting ? 'Menerima...' : 'Terima Undangan'}
            </Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-4">
            <dl className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-canvas p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted">Produk</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {selected.productName ?? 'Produk'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Pengundang</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {selected.inviterBusinessName ?? 'UMKM lain'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Supplier saat ini</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {selected.supplierName ?? 'Supplier'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted">Total draft saat ini</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {selected.totalQuantity} {unitLabel(selected)} ·{' '}
                  {formatRupiah(selected.totalAmount)}
                </dd>
              </div>
            </dl>

            {selected.message && (
              <div className="rounded-lg border border-line bg-surface px-3.5 py-3 text-sm leading-relaxed text-ink">
                <p className="text-xs font-semibold text-muted">Pesan</p>
                <p className="mt-1">“{selected.message}”</p>
              </div>
            )}

            <TextField
              id="accept-invitation-quantity"
              label={`Jumlah kebutuhan Anda (${unitLabel(selected)})`}
              type="number"
              inputMode="numeric"
              min={1}
              max={1_000_000}
              step={1}
              required
              value={quantity}
              disabled={accepting}
              onChange={(event) => {
                setQuantity(event.target.value)
                if (modalError) setModalError(null)
              }}
            />

            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-relaxed text-amber-900">
              <Clock3 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                Setelah diterima, jumlah Anda digabungkan dengan peserta lain.
                Harga tier, total, dan pembagian biaya dihitung ulang backend.
                Draft menjadi versi baru, semua persetujuan sebelumnya tidak
                berlaku, dan seluruh peserta—termasuk Anda—harus menyetujui
                ulang sebelum pesanan dapat difinalisasi.
              </p>
            </div>

            {modalError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                <CircleAlert
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{modalError}</span>
              </div>
            )}
          </div>
        )}
      </Modal>
    </section>
  )
}
