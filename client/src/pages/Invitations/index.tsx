import {
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Copy,
  Inbox,
  Link2,
  LoaderCircle,
  MailPlus,
  RefreshCw,
  Send,
  ShieldCheck,
  TriangleAlert,
  UserPlus,
  XCircle,
} from 'lucide-react'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import { Link, useSearchParams } from 'react-router'
import { EmptyState } from '../../components/shared/EmptyState'
import { PageHeader } from '../../components/shared/PageHeader'
import { PageError, PageLoading } from '../../components/shared/PageState'
import { StatusBadge } from '../../components/shared/StatusBadge'
import { Button } from '../../components/ui/Button'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { TextField, TextareaField } from '../../components/ui/FormFields'
import { Modal } from '../../components/ui/Modal'
import { useApiData } from '../../hooks/useApiData'
import { getErrorMessage } from '../../services/api'
import {
  acceptInvitation,
  cancelInvitation,
  createInvitation,
  declineInvitation,
  listIncomingInvitations,
  listOutgoingInvitations,
} from '../../services/invitations'
import { listGroupOrders } from '../../services/orders'
import { useApp } from '../../store/AppContext'
import type {
  CreateInvitationResult,
  GroupOrder,
  GroupOrderInvitation,
  InvitationAcceptResult,
  InvitationMode,
} from '../../types'
import { formatDateTime } from '../../utils/format'

type InvitationTab = 'incoming' | 'outgoing' | 'create'

interface InvitationLists {
  incoming: GroupOrderInvitation[]
  outgoing: GroupOrderInvitation[]
}

type CreatedMeta =
  | { mode: 'email'; email: string }
  | { mode: 'link' }

const emptyLists: InvitationLists = { incoming: [], outgoing: [] }

const tabs: Array<{ id: InvitationTab; label: string }> = [
  { id: 'incoming', label: 'Undangan Masuk' },
  { id: 'outgoing', label: 'Undangan Keluar' },
  { id: 'create', label: 'Buat Undangan' },
]

async function loadInvitationLists(): Promise<InvitationLists> {
  const [incoming, outgoing] = await Promise.all([
    listIncomingInvitations(),
    listOutgoingInvitations(),
  ])
  return { incoming, outgoing }
}

function tabFromParam(value: string | null): InvitationTab {
  if (value === 'outgoing') return 'outgoing'
  if (value === 'create' || value === 'buat') return 'create'
  return 'incoming'
}

function productNameOfOrder(order: GroupOrder): string {
  return (
    order.items.find((item) => item.productId === order.productId)
      ?.productName ??
    order.items[0]?.productName ??
    'Produk'
  )
}

function parsePositiveInteger(value: string): number | null {
  const trimmed = value.trim()
  if (!/^\d+$/.test(trimmed)) return null
  const parsed = Number(trimmed)
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 1_000_000) {
    return null
  }
  return parsed
}

function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-medium text-red-700"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

interface IncomingTabProps {
  invitations: GroupOrderInvitation[]
  onAccepted: (result: InvitationAcceptResult) => void
  onDeclined: (invitation: GroupOrderInvitation) => void
}

function IncomingTab({
  invitations,
  onAccepted,
  onDeclined,
}: IncomingTabProps) {
  const [acceptTarget, setAcceptTarget] =
    useState<GroupOrderInvitation | null>(null)
  const [acceptQuantity, setAcceptQuantity] = useState('')
  const [quantityError, setQuantityError] = useState<string | undefined>()
  const [acceptError, setAcceptError] = useState<string | null>(null)
  const [accepting, setAccepting] = useState(false)

  const [declineTarget, setDeclineTarget] =
    useState<GroupOrderInvitation | null>(null)
  const [declineReason, setDeclineReason] = useState('')
  const [declineError, setDeclineError] = useState<string | null>(null)
  const [declining, setDeclining] = useState(false)

  const pending = invitations.filter((item) => item.status === 'pending')
  const history = invitations.filter((item) => item.status !== 'pending')

  function openAccept(invitation: GroupOrderInvitation) {
    if (accepting || invitation.groupOrderStatus === 'finalized') return
    setAcceptTarget(invitation)
    setAcceptQuantity('')
    setQuantityError(undefined)
    setAcceptError(null)
  }

  function closeAccept() {
    if (accepting) return
    setAcceptTarget(null)
    setAcceptQuantity('')
    setQuantityError(undefined)
    setAcceptError(null)
  }

  async function handleAcceptSubmit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (!acceptTarget || accepting) return
    const quantity = parsePositiveInteger(acceptQuantity)
    if (quantity === null) {
      setQuantityError('Jumlah harus bilangan bulat antara 1 dan 1.000.000.')
      return
    }
    setQuantityError(undefined)
    setAcceptError(null)
    setAccepting(true)
    try {
      const result = await acceptInvitation(acceptTarget.id, quantity)
      onAccepted(result)
      setAcceptTarget(null)
      setAcceptQuantity('')
    } catch (error) {
      setAcceptError(getErrorMessage(error, 'Gagal menerima undangan.'))
    } finally {
      setAccepting(false)
    }
  }

  function openDecline(invitation: GroupOrderInvitation) {
    if (declining) return
    setDeclineTarget(invitation)
    setDeclineReason('')
    setDeclineError(null)
  }

  function closeDecline() {
    if (declining) return
    setDeclineTarget(null)
    setDeclineReason('')
    setDeclineError(null)
  }

  async function handleDeclineSubmit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (!declineTarget || declining) return
    if (declineReason.trim().length > 500) {
      setDeclineError('Alasan penolakan maksimal 500 karakter.')
      return
    }
    setDeclineError(null)
    setDeclining(true)
    try {
      const updated = await declineInvitation(
        declineTarget.id,
        declineReason.trim() || undefined,
      )
      onDeclined(updated)
      setDeclineTarget(null)
      setDeclineReason('')
    } catch (error) {
      setDeclineError(getErrorMessage(error, 'Gagal menolak undangan.'))
    } finally {
      setDeclining(false)
    }
  }

  if (invitations.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title="Belum ada undangan masuk"
        description="Undangan dari UMKM lain untuk bergabung ke draft group order akan tampil di sini. Anda dapat menerima dengan jumlah kebutuhan sendiri atau menolaknya."
        action={
          <Link to="/app/group-orders" className={buttonClassName('secondary')}>
            Lihat Group Buying
          </Link>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      {pending.length === 0 ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3.5 text-sm text-muted">
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0 text-brand"
            aria-hidden="true"
          />
          <p>Tidak ada undangan yang menunggu respons Anda saat ini.</p>
        </div>
      ) : (
        <section aria-labelledby="pending-incoming-heading" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="pending-incoming-heading"
              className="text-sm font-bold tracking-wider text-brand-dark uppercase"
            >
              Menunggu respons ({pending.length})
            </h2>
          </div>
          <div className="space-y-4">
            {pending.map((invitation) => {
              const finalized = invitation.groupOrderStatus === 'finalized'
              const unit = invitation.productUnit ?? 'unit'
              return (
                <article
                  key={invitation.id}
                  className="rounded-xl border border-amber-200/80 bg-surface p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-xs font-bold tracking-wider text-muted uppercase">
                        {invitation.orderNumber}
                      </p>
                      <h3 className="mt-1 text-lg font-bold break-words text-ink">
                        {invitation.productName ?? 'Produk group order'}
                      </h3>
                      <p className="mt-1 text-sm text-muted">
                        Diundang oleh{' '}
                        <span className="font-semibold text-ink">
                          {invitation.inviterBusinessName ?? 'UMKM lain'}
                        </span>
                        {invitation.inviterUserName
                          ? ` (${invitation.inviterUserName})`
                          : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <StatusBadge status={invitation.status} />
                      <StatusBadge status={invitation.groupOrderStatus} />
                    </div>
                  </div>

                  <p className="mt-3 flex items-start gap-2 text-xs text-muted">
                    <Clock3
                      className="mt-0.5 size-3.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      Berlaku sampai{' '}
                      <span className="font-semibold text-ink tabular-nums">
                        {formatDateTime(invitation.expiresAt)}
                      </span>
                    </span>
                  </p>

                  {invitation.message && (
                    <p className="mt-3 rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-sm leading-relaxed break-words text-ink">
                      “{invitation.message}”
                    </p>
                  )}

                  {finalized && (
                    <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                      <TriangleAlert
                        className="mt-0.5 size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                      Draft group order sudah selesai sehingga tidak dapat
                      menerima peserta baru. Anda masih dapat menolak undangan
                      ini.
                    </p>
                  )}

                  <div className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
                    <Button
                      variant="danger"
                      onClick={() => openDecline(invitation)}
                      disabled={declining}
                      className="w-full sm:w-auto"
                    >
                      <XCircle className="size-4" aria-hidden="true" />
                      Tolak
                    </Button>
                    <Button
                      onClick={() => openAccept(invitation)}
                      disabled={finalized || accepting}
                      className="w-full sm:w-auto"
                    >
                      <Check className="size-4" aria-hidden="true" />
                      Terima
                    </Button>
                  </div>
                  <p className="mt-2 text-right text-[11px] text-muted sm:text-xs">
                    Jumlah kebutuhan Anda dalam {unit} ditentukan saat menerima.
                  </p>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section aria-labelledby="history-incoming-heading" className="space-y-3">
          <h2
            id="history-incoming-heading"
            className="text-sm font-bold tracking-wider text-muted uppercase"
          >
            Riwayat undangan masuk
          </h2>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {history.map((invitation) => (
              <li
                key={invitation.id}
                className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold break-words text-ink">
                    {invitation.orderNumber} ·{' '}
                    {invitation.productName ?? 'Produk'}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    Dari {invitation.inviterBusinessName ?? 'UMKM lain'} ·
                    Diundang {formatDateTime(invitation.createdAt)}
                  </p>
                  {invitation.status === 'accepted' &&
                    invitation.acceptedQuantity !== null && (
                      <p className="mt-1 text-xs text-muted">
                        Diterima sebanyak{' '}
                        <span className="font-semibold text-ink">
                          {invitation.acceptedQuantity}{' '}
                          {invitation.productUnit ?? 'unit'}
                        </span>
                        {invitation.respondedAt
                          ? ` · ${formatDateTime(invitation.respondedAt)}`
                          : ''}
                      </p>
                    )}
                  {invitation.status === 'declined' && (
                    <p className="mt-1 text-xs text-muted">
                      Ditolak
                      {invitation.respondedAt
                        ? ` · ${formatDateTime(invitation.respondedAt)}`
                        : ''}
                      {invitation.declineReason
                        ? ` · Alasan: ${invitation.declineReason}`
                        : ' · tanpa alasan'}
                    </p>
                  )}
                  {invitation.status === 'expired' && (
                    <p className="mt-1 text-xs text-muted">
                      Kedaluwarsa · batas {formatDateTime(invitation.expiresAt)}
                    </p>
                  )}
                  {invitation.status === 'cancelled' && (
                    <p className="mt-1 text-xs text-muted">
                      Dibatalkan oleh pengundang.
                    </p>
                  )}
                </div>
                <StatusBadge
                  status={invitation.status}
                  className="shrink-0 self-start"
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <Modal
        open={acceptTarget !== null}
        onClose={closeAccept}
        title={
          acceptTarget
            ? `Terima undangan ${acceptTarget.orderNumber}?`
            : 'Terima undangan'
        }
        description={
          acceptTarget
            ? `${acceptTarget.productName ?? 'Produk group order'} dari ${acceptTarget.inviterBusinessName ?? 'UMKM lain'}`
            : undefined
        }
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
                void handleAcceptSubmit()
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
              {accepting ? 'Memproses...' : 'Terima Undangan'}
            </Button>
          </>
        }
      >
        {acceptTarget && (
          <form noValidate onSubmit={handleAcceptSubmit} className="space-y-4">
            {acceptError && <ErrorAlert message={acceptError} />}
            <TextField
              id="accept-invitation-quantity"
              label={`Jumlah kebutuhan Anda (${acceptTarget.productUnit ?? 'unit'})`}
              type="number"
              inputMode="numeric"
              min={1}
              max={1_000_000}
              step={1}
              placeholder="Contoh: 50"
              hint="Jumlah ini akan ditambahkan ke total draft group order."
              value={acceptQuantity}
              onChange={(event) => {
                setAcceptQuantity(event.target.value)
                if (quantityError) setQuantityError(undefined)
              }}
              error={quantityError}
              disabled={accepting}
              required
            />
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm leading-relaxed text-amber-900">
              <TriangleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p>
                Menerima undangan akan menambahkan UMKM Anda sebagai peserta,
                menghitung ulang total dan tier harga draft ke versi
                berikutnya, serta mengatur ulang persetujuan{' '}
                <strong>semua peserta</strong> menjadi Menunggu. Bila total
                melebihi tier harga tertinggi, Anda perlu menghubungi supplier.
              </p>
            </div>
            <button type="submit" className="sr-only">
              Terima undangan
            </button>
          </form>
        )}
      </Modal>

      <Modal
        open={declineTarget !== null}
        onClose={closeDecline}
        title={
          declineTarget
            ? `Tolak undangan ${declineTarget.orderNumber}?`
            : 'Tolak undangan'
        }
        description={
          declineTarget
            ? `${declineTarget.productName ?? 'Produk group order'} dari ${declineTarget.inviterBusinessName ?? 'UMKM lain'}`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeDecline}
              disabled={declining}
            >
              Batal
            </Button>
            <Button
              variant="danger-solid"
              onClick={() => {
                void handleDeclineSubmit()
              }}
              disabled={declining}
            >
              {declining ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <XCircle className="size-4" aria-hidden="true" />
              )}
              {declining ? 'Memproses...' : 'Tolak Undangan'}
            </Button>
          </>
        }
      >
        {declineTarget && (
          <form noValidate onSubmit={handleDeclineSubmit} className="space-y-4">
            {declineError && <ErrorAlert message={declineError} />}
            <p className="text-sm leading-relaxed text-muted">
              Undangan yang ditolak tidak dapat diterima kembali. Draft group
              order tidak berubah bila Anda menolak.
            </p>
            <TextareaField
              id="decline-invitation-reason"
              label="Alasan penolakan (opsional)"
              placeholder="Contoh: Jumlah kebutuhan belum sesuai."
              hint="Maksimal 500 karakter. Boleh dikosongkan."
              maxLength={500}
              rows={3}
              value={declineReason}
              onChange={(event) => setDeclineReason(event.target.value)}
              disabled={declining}
            />
            <button type="submit" className="sr-only">
              Tolak undangan
            </button>
          </form>
        )}
      </Modal>
    </div>
  )
}

interface OutgoingTabProps {
  invitations: GroupOrderInvitation[]
  onCancelled: (invitation: GroupOrderInvitation) => void
}

function OutgoingTab({ invitations, onCancelled }: OutgoingTabProps) {
  const [cancelTarget, setCancelTarget] =
    useState<GroupOrderInvitation | null>(null)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState(false)

  function openCancel(invitation: GroupOrderInvitation) {
    if (cancelling) return
    setCancelTarget(invitation)
    setCancelError(null)
  }

  function closeCancel() {
    if (cancelling) return
    setCancelTarget(null)
    setCancelError(null)
  }

  async function handleConfirmCancel() {
    if (!cancelTarget || cancelling) return
    setCancelError(null)
    setCancelling(true)
    try {
      const updated = await cancelInvitation(cancelTarget.id)
      onCancelled(updated)
      setCancelTarget(null)
    } catch (error) {
      setCancelError(getErrorMessage(error, 'Gagal membatalkan undangan.'))
    } finally {
      setCancelling(false)
    }
  }

  if (invitations.length === 0) {
    return (
      <EmptyState
        icon={Send}
        title="Belum ada undangan keluar"
        description="Undangan yang Anda buat lewat email terdaftar atau tautan sekali pakai akan tercatat di sini beserta statusnya."
        action={
          <Link
            to="/app/invitations?tab=create"
            className={buttonClassName('primary')}
          >
            Buat Undangan
          </Link>
        }
      />
    )
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Pantau status undangan yang Anda kirim. URL tautan undangan tidak
        ditampilkan ulang di sini karena hanya ditampilkan sekali saat dibuat.
      </p>
      <ul className="space-y-4">
        {invitations.map((invitation) => {
          const isPending = invitation.status === 'pending'
          const isLink = invitation.mode === 'link'
          const targetLabel = isLink
            ? 'Link undangan'
            : (invitation.inviteeEmail ??
              invitation.inviteeBusinessName ??
              'UMKM terdaftar')
          return (
            <li
              key={invitation.id}
              className="rounded-xl border border-line bg-surface p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-light bg-brand-light px-2.5 py-1 text-xs font-semibold text-brand-dark">
                      {isLink ? (
                        <Link2 className="size-3.5" aria-hidden="true" />
                      ) : (
                        <MailPlus className="size-3.5" aria-hidden="true" />
                      )}
                      {isLink ? 'Link undangan' : 'Email terdaftar'}
                    </span>
                    <span className="text-xs font-bold tracking-wider text-muted uppercase">
                      {invitation.orderNumber}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold break-words text-ink">
                    {invitation.productName ?? 'Produk group order'}
                  </h3>
                  <p className="mt-1 text-sm break-all text-muted">
                    {isLink ? (
                      'Dibagikan sebagai tautan sekali pakai'
                    ) : (
                      <>
                        Untuk{' '}
                        <span className="font-semibold text-ink">
                          {targetLabel}
                        </span>
                      </>
                    )}
                  </p>
                  {!isLink && invitation.inviteeBusinessName && (
                    <p className="mt-0.5 text-xs text-muted">
                      UMKM: {invitation.inviteeBusinessName}
                    </p>
                  )}
                </div>
                <StatusBadge
                  status={invitation.status}
                  className="shrink-0 self-start"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Send className="size-3.5" aria-hidden="true" />
                  Dibuat {formatDateTime(invitation.createdAt)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="size-3.5" aria-hidden="true" />
                  {invitation.status === 'expired'
                    ? `Kedaluwarsa ${formatDateTime(invitation.expiresAt)}`
                    : `Batas ${formatDateTime(invitation.expiresAt)}`}
                </span>
              </div>

              {invitation.message && (
                <p className="mt-3 rounded-lg border border-line bg-canvas px-3.5 py-2.5 text-sm leading-relaxed break-words text-ink">
                  “{invitation.message}”
                </p>
              )}

              {invitation.status === 'accepted' &&
                invitation.acceptedQuantity !== null && (
                  <p className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3.5 py-2.5 text-sm text-green-800">
                    Diterima oleh{' '}
                    <span className="font-semibold">
                      {invitation.inviteeBusinessName ?? 'UMKM'}
                    </span>{' '}
                    sebanyak{' '}
                    <span className="font-semibold tabular-nums">
                      {invitation.acceptedQuantity}{' '}
                      {invitation.productUnit ?? 'unit'}
                    </span>
                    {invitation.respondedAt
                      ? ` · ${formatDateTime(invitation.respondedAt)}`
                      : ''}
                  </p>
                )}
              {invitation.status === 'declined' && (
                <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                  Ditolak
                  {invitation.inviteeBusinessName
                    ? ` oleh ${invitation.inviteeBusinessName}`
                    : ''}
                  {invitation.respondedAt
                    ? ` · ${formatDateTime(invitation.respondedAt)}`
                    : ''}
                  {invitation.declineReason
                    ? ` · Alasan: ${invitation.declineReason}`
                    : ' · tanpa alasan'}
                </p>
              )}
              {invitation.status === 'cancelled' && (
                <p className="mt-3 text-xs text-muted">
                  Undangan dibatalkan
                  {invitation.respondedAt
                    ? ` · ${formatDateTime(invitation.respondedAt)}`
                    : ''}
                  .
                </p>
              )}

              {isPending && (
                <div className="mt-4 flex flex-col gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
                  <Button
                    variant="danger"
                    onClick={() => openCancel(invitation)}
                    disabled={cancelling}
                    className="w-full sm:w-auto"
                  >
                    <XCircle className="size-4" aria-hidden="true" />
                    Batalkan
                  </Button>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <Modal
        open={cancelTarget !== null}
        onClose={closeCancel}
        title={
          cancelTarget
            ? `Batalkan undangan ${cancelTarget.orderNumber}?`
            : 'Batalkan undangan'
        }
        description={
          cancelTarget
            ? cancelTarget.mode === 'link'
              ? 'Tautan undangan ini tidak dapat digunakan lagi setelah dibatalkan.'
              : `Undangan untuk ${cancelTarget.inviteeEmail ?? cancelTarget.inviteeBusinessName ?? 'UMKM'} tidak dapat diterima lagi setelah dibatalkan.`
            : undefined
        }
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeCancel}
              disabled={cancelling}
            >
              Kembali
            </Button>
            <Button
              variant="danger-solid"
              onClick={() => {
                void handleConfirmCancel()
              }}
              disabled={cancelling}
            >
              {cancelling ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <XCircle className="size-4" aria-hidden="true" />
              )}
              {cancelling ? 'Membatalkan...' : 'Batalkan Undangan'}
            </Button>
          </>
        }
      >
        {cancelError && <ErrorAlert message={cancelError} />}
        <p className="text-sm leading-relaxed text-muted">
          Anda dapat membuat undangan baru untuk UMKM yang sama atau membuat
          tautan baru setelahnya. Tindakan ini tidak mengubah draft group
          order.
        </p>
      </Modal>
    </div>
  )
}

interface CreateInvitationTabProps {
  currentBusinessId: string
  initialOrderId: string | null
  onCreated: (
    invitation: GroupOrderInvitation,
    meta: CreatedMeta,
  ) => void
}

function CreateInvitationTab({
  currentBusinessId,
  initialOrderId,
  onCreated,
}: CreateInvitationTabProps) {
  const {
    data: orders,
    loading,
    error,
    reload,
  } = useApiData<GroupOrder[]>(listGroupOrders, [])
  const [createTarget, setCreateTarget] = useState<{
    order: GroupOrder
    mode: InvitationMode
  } | null>(null)
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [emailError, setEmailError] = useState<string | undefined>()
  const [modalError, setModalError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [linkResult, setLinkResult] = useState<CreateInvitationResult | null>(
    null,
  )
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>(
    'idle',
  )
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const eligibleOrders = orders
    .filter(
      (order) =>
        order.status !== 'finalized' &&
        order.items.some((item) => item.businessId === currentBusinessId),
    )
    .sort((a, b) => {
      if (initialOrderId) {
        if (a.id === initialOrderId && b.id !== initialOrderId) return -1
        if (b.id === initialOrderId && a.id !== initialOrderId) return 1
      }
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
    })

  function openCreate(order: GroupOrder, mode: InvitationMode) {
    if (submitting) return
    setCreateTarget({ order, mode })
    setEmail('')
    setMessage('')
    setEmailError(undefined)
    setModalError(null)
    setLinkResult(null)
    setCopyState('idle')
  }

  function resetCreateState() {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
    setCreateTarget(null)
    setEmail('')
    setMessage('')
    setEmailError(undefined)
    setModalError(null)
    setLinkResult(null)
    setCopyState('idle')
  }

  function closeCreateModal() {
    if (submitting) return
    resetCreateState()
  }

  async function handleCreateSubmit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (!createTarget || submitting) return
    setModalError(null)

    let trimmedEmail = ''
    if (createTarget.mode === 'email') {
      trimmedEmail = email.trim()
      if (!trimmedEmail) {
        setEmailError('Email wajib diisi.')
        return
      }
      if (
        trimmedEmail.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
      ) {
        setEmailError('Format email belum benar.')
        return
      }
      setEmailError(undefined)
    }

    const trimmedMessage = message.trim()
    if (trimmedMessage.length > 500) {
      setModalError('Pesan undangan maksimal 500 karakter.')
      return
    }

    setSubmitting(true)
    try {
      if (createTarget.mode === 'email') {
        const result = await createInvitation({
          mode: 'email',
          groupOrderId: createTarget.order.id,
          email: trimmedEmail,
          ...(trimmedMessage ? { message: trimmedMessage } : {}),
        })
        onCreated(result.invitation, { mode: 'email', email: trimmedEmail })
        resetCreateState()
      } else {
        const result = await createInvitation({
          mode: 'link',
          groupOrderId: createTarget.order.id,
          ...(trimmedMessage ? { message: trimmedMessage } : {}),
        })
        onCreated(result.invitation, { mode: 'link' })
        if (!result.inviteUrl) {
          throw new Error('Tautan undangan tidak tersedia pada respons server.')
        }
        setLinkResult(result)
        setCopyState('idle')
      }
    } catch (caught) {
      setModalError(getErrorMessage(caught, 'Gagal membuat undangan.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCopyLink() {
    const url = linkResult?.inviteUrl
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopyState('copied')
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopyState('idle')
        copyTimerRef.current = null
      }, 2500)
    } catch {
      setCopyState('error')
    }
  }

  if (loading) {
    return <PageLoading label="Memuat draft yang dapat diundang..." />
  }

  if (error) {
    return (
      <PageError
        title="Gagal memuat draft group order"
        message={getErrorMessage(
          error,
          'Daftar draft tidak dapat dimuat. Silakan coba lagi.',
        )}
        onRetry={() => {
          void reload()
        }}
      />
    )
  }

  if (eligibleOrders.length === 0) {
    return (
      <EmptyState
        icon={UserPlus}
        title="Belum ada draft yang dapat diundang"
        description="Anda hanya dapat mengundang UMKM lain pada draft group order yang belum difinalisasi dan melibatkan UMKM Anda sebagai peserta aktif."
        action={
          <Link to="/app/group-orders" className={buttonClassName('secondary')}>
            Lihat Group Buying
          </Link>
        }
      />
    )
  }

  const isLinkResult = Boolean(linkResult?.inviteUrl)
  const modalTitle = isLinkResult
    ? 'Tautan undangan siap dibagikan'
    : createTarget?.mode === 'email'
      ? 'Undang via Email'
      : 'Buat Link Undangan'
  const modalDescription =
    createTarget !== null
      ? `${createTarget.order.orderNumber} · ${productNameOfOrder(createTarget.order)}`
      : undefined

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-4 py-3.5 text-sm text-muted">
        <ShieldCheck
          className="mt-0.5 size-4 shrink-0 text-brand"
          aria-hidden="true"
        />
        <p>
          Pilih draft non-final yang melibatkan UMKM Anda. Undangan email
          tercatat di aplikasi Himpun tanpa mengirim email eksternal, sedangkan
          tautan undangan berlaku 72 jam dan hanya dapat digunakan satu kali.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {eligibleOrders.map((order) => {
          const highlighted = order.id === initialOrderId
          return (
            <article
              key={order.id}
              className={`flex flex-col rounded-xl border bg-surface p-5 ${
                highlighted
                  ? 'border-brand-accent/60 ring-1 ring-brand-accent/25'
                  : 'border-line'
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-bold tracking-wider text-muted uppercase">
                    {order.orderNumber}
                  </p>
                  <h3 className="mt-1 text-lg font-bold break-words text-ink">
                    {productNameOfOrder(order)}
                  </h3>
                  <p className="mt-0.5 text-sm text-muted">
                    {order.items.length} peserta · Total {order.totalQuantity}{' '}
                    unit
                  </p>
                </div>
                <StatusBadge status={order.status} className="shrink-0" />
              </div>

              <div className="mt-auto flex flex-col gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
                <Button
                  variant="secondary"
                  onClick={() => openCreate(order, 'email')}
                  disabled={submitting}
                  className="w-full sm:w-auto"
                >
                  <MailPlus className="size-4" aria-hidden="true" />
                  Undang via Email
                </Button>
                <Button
                  onClick={() => openCreate(order, 'link')}
                  disabled={submitting}
                  className="w-full sm:w-auto"
                >
                  <Link2 className="size-4" aria-hidden="true" />
                  Buat Link
                </Button>
              </div>
            </article>
          )
        })}
      </div>

      <Modal
        open={createTarget !== null}
        onClose={closeCreateModal}
        title={modalTitle}
        description={modalDescription}
        footer={
          isLinkResult ? (
            <Button variant="secondary" onClick={closeCreateModal}>
              Tutup
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                onClick={closeCreateModal}
                disabled={submitting}
              >
                Batal
              </Button>
              <Button
                onClick={() => {
                  void handleCreateSubmit()
                }}
                disabled={submitting}
              >
                {submitting ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : createTarget?.mode === 'email' ? (
                  <Send className="size-4" aria-hidden="true" />
                ) : (
                  <Link2 className="size-4" aria-hidden="true" />
                )}
                {submitting
                  ? 'Memproses...'
                  : createTarget?.mode === 'email'
                    ? 'Kirim Undangan'
                    : 'Buat Link Undangan'}
              </Button>
            </>
          )
        }
      >
        {createTarget && linkResult?.inviteUrl ? (
          <div className="space-y-4">
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-medium text-emerald-800"
            >
              <CheckCircle2
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                Tautan berhasil dibuat. Bagikan URL berikut kepada UMKM yang
                ingin Anda undang ke {createTarget.order.orderNumber}.
              </span>
            </div>
            <TextField
              id="created-invitation-url"
              label="URL undangan"
              value={linkResult.inviteUrl}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
              hint="Pilih URL lalu salin bila tombol tidak tersedia."
              className="font-mono text-sm"
            />
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                onClick={() => {
                  void handleCopyLink()
                }}
                className="w-full sm:w-auto"
              >
                {copyState === 'copied' ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
                {copyState === 'copied' ? 'Tersalin' : 'Salin Link'}
              </Button>
              {copyState === 'copied' && (
                <span
                  role="status"
                  className="text-sm font-semibold text-brand-dark"
                >
                  Tersalin ke clipboard
                </span>
              )}
            </div>
            {copyState === 'error' && (
              <p role="alert" className="text-sm text-danger">
                Gagal menyalin otomatis. Pilih kolom URL di atas lalu salin
                secara manual.
              </p>
            )}
            <ul className="space-y-2 rounded-xl border border-line bg-canvas px-4 py-3.5 text-sm leading-relaxed text-muted">
              <li className="flex items-start gap-2">
                <Clock3
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span>Berlaku 72 jam sejak tautan dibuat.</span>
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span>
                  Hanya dapat digunakan satu kali oleh satu UMKM dan tidak dapat
                  diterima oleh UMKM Anda sendiri atau peserta yang sudah
                  bergabung.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <TriangleAlert
                  className="mt-0.5 size-4 shrink-0 text-amber-600"
                  aria-hidden="true"
                />
                <span>
                  URL lengkap hanya ditampilkan sekali ini dan tidak dapat
                  dilihat lagi setelah dialog ditutup. Buat tautan baru bila URL
                  hilang.
                </span>
              </li>
            </ul>
          </div>
        ) : (
          createTarget && (
            <form
              noValidate
              onSubmit={handleCreateSubmit}
              className="space-y-4"
            >
              {modalError && <ErrorAlert message={modalError} />}
              <div className="rounded-xl border border-line bg-canvas px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={createTarget.order.status} />
                  <span className="text-xs text-muted">
                    {createTarget.order.items.length} peserta
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {createTarget.mode === 'email'
                    ? 'Email harus terdaftar sebagai akun UMKM di Himpun. Undangan akan muncul di menu Undangan akun tersebut.'
                    : 'Tautan undangan dapat dibuka siapa saja, namun hanya UMKM yang masuk dengan profil lengkap dan belum menjadi peserta yang dapat menerima atau menolaknya.'}
                </p>
              </div>

              {createTarget.mode === 'email' && (
                <TextField
                  id="create-invitation-email"
                  label="Email UMKM terdaftar"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  placeholder="nama@usaha.id"
                  hint="Masukkan email akun Himpun milik UMKM yang ingin diundang."
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (emailError) setEmailError(undefined)
                  }}
                  error={emailError}
                  disabled={submitting}
                  required
                />
              )}

              <TextareaField
                id="create-invitation-message"
                label="Pesan undangan (opsional)"
                placeholder="Contoh: Ayo bergabung agar harga grosir lebih hemat."
                hint="Maksimal 500 karakter."
                maxLength={500}
                rows={3}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                disabled={submitting}
              />

              {createTarget.mode === 'link' && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm leading-relaxed text-amber-900">
                  <TriangleAlert
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <p>
                    Tautan berlaku 72 jam dan hanya dapat digunakan sekali. URL
                    lengkap hanya ditampilkan sekali setelah dibuat, jadi simpan
                    baik-baik sebelum menutup dialog.
                  </p>
                </div>
              )}

              <button type="submit" className="sr-only">
                {createTarget.mode === 'email'
                  ? 'Kirim undangan'
                  : 'Buat link undangan'}
              </button>
            </form>
          )
        )}
      </Modal>
    </div>
  )
}

export default function InvitationsPage() {
  const {
    currentBusiness,
    refreshPendingApprovals,
    refreshPendingInvitations,
  } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const {
    data,
    loading,
    error,
    reload,
    setData,
  } = useApiData<InvitationLists>(loadInvitationLists, emptyLists)
  const [notice, setNotice] = useState<string | null>(null)

  const tab = tabFromParam(searchParams.get('tab'))
  const initialOrderId = searchParams.get('orderId')

  const selectTab = (next: InvitationTab) => {
    const nextParams = new URLSearchParams(searchParams)
    if (next === 'incoming') {
      nextParams.delete('tab')
    } else {
      nextParams.set('tab', next)
    }
    if (next !== 'create') {
      nextParams.delete('orderId')
    }
    setNotice(null)
    setSearchParams(nextParams, { replace: true })
  }

  const pendingIncomingCount = data.incoming.filter(
    (item) =>
      item.status === 'pending' && item.groupOrderStatus !== 'finalized',
  ).length

  const handleAccepted = useCallback(
    (result: InvitationAcceptResult) => {
      setData((prev) => ({
        ...prev,
        incoming: prev.incoming.map((item) =>
          item.id === result.invitation.id ? result.invitation : item,
        ),
      }))
      setNotice(
        `Undangan ${result.invitation.orderNumber} diterima. Draft menjadi versi ${result.order.draftVersion} dan seluruh peserta perlu menyetujui ulang.`,
      )
      void refreshPendingApprovals()
      void refreshPendingInvitations()
    },
    [refreshPendingApprovals, refreshPendingInvitations, setData],
  )

  const handleDeclined = useCallback(
    (invitation: GroupOrderInvitation) => {
      setData((prev) => ({
        ...prev,
        incoming: prev.incoming.map((item) =>
          item.id === invitation.id ? invitation : item,
        ),
      }))
      setNotice(`Undangan ${invitation.orderNumber} telah ditolak.`)
      void refreshPendingInvitations()
    },
    [refreshPendingInvitations, setData],
  )

  const handleCancelled = useCallback(
    (invitation: GroupOrderInvitation) => {
      setData((prev) => ({
        ...prev,
        outgoing: prev.outgoing.map((item) =>
          item.id === invitation.id ? invitation : item,
        ),
      }))
      setNotice(`Undangan ${invitation.orderNumber} telah dibatalkan.`)
    },
    [setData],
  )

  const handleCreated = useCallback(
    (invitation: GroupOrderInvitation, meta: CreatedMeta) => {
      setData((prev) => ({
        ...prev,
        outgoing: [
          invitation,
          ...prev.outgoing.filter((item) => item.id !== invitation.id),
        ],
      }))
      setNotice(
        meta.mode === 'email'
          ? `Undangan untuk ${meta.email} berhasil dibuat dan muncul di Undangan UMKM tersebut.`
          : `Tautan undangan untuk ${invitation.orderNumber} berhasil dibuat.`,
      )
    },
    [setData],
  )

  const header = (
    <PageHeader
      eyebrow="Kolaborasi UMKM"
      title="Undangan"
      description="Terima undangan bergabung ke draft group order UMKM lain, pantau undangan yang Anda kirim, dan undang peserta baru lewat email terdaftar atau tautan sekali pakai."
      actions={
        <Button
          variant="secondary"
          onClick={() => {
            void reload()
          }}
          disabled={loading}
        >
          <RefreshCw
            className={`size-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          Muat ulang
        </Button>
      }
    />
  )

  if (loading) {
    return (
      <div className="space-y-6">
        {header}
        <PageLoading label="Memuat undangan..." />
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        {header}
        <PageError
          title="Gagal memuat undangan"
          message={getErrorMessage(
            error,
            'Daftar undangan tidak dapat dimuat. Silakan coba lagi.',
          )}
          onRetry={() => {
            void reload()
          }}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {header}

      <div
        role="group"
        aria-label="Tab undangan"
        className="grid gap-2 sm:grid-cols-3"
      >
        {tabs.map((item) => {
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => selectTab(item.id)}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-surface text-ink hover:border-brand-accent/50 hover:bg-brand-light/50'
              }`}
            >
              {item.label}
              {item.id === 'incoming' && pendingIncomingCount > 0 && (
                <span
                  className={`inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'border border-amber-200 bg-amber-100 text-amber-950'
                  }`}
                >
                  {pendingIncomingCount}
                  <span className="sr-only"> menunggu respons</span>
                </span>
              )}
            </button>
          )
        })}
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{notice}</span>
        </div>
      )}

      {tab === 'incoming' && (
        <IncomingTab
          invitations={data.incoming}
          onAccepted={handleAccepted}
          onDeclined={handleDeclined}
        />
      )}

      {tab === 'outgoing' && (
        <OutgoingTab
          invitations={data.outgoing}
          onCancelled={handleCancelled}
        />
      )}

      {tab === 'create' && (
        <CreateInvitationTab
          currentBusinessId={currentBusiness?.id ?? ''}
          initialOrderId={initialOrderId}
          onCreated={handleCreated}
        />
      )}
    </div>
  )
}
