import {
  Check,
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  Search,
  UserPlus,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useApiData } from '../../hooks/useApiData'
import { ApiError, getErrorMessage } from '../../services/api'
import {
  cancelInvitation,
  createInvitation,
  listOrderInvitations,
  searchInvitationCandidates,
} from '../../services/invitations'
import type {
  GroupOrderInvitation,
  InvitationCandidate,
} from '../../types'
import { formatDateTime, formatRupiah } from '../../utils/format'
import { Button } from '../ui/Button'
import { TextField, TextareaField } from '../ui/FormFields'
import { Modal } from '../ui/Modal'
import { StatusBadge } from './StatusBadge'

interface OrderInvitationsSectionProps {
  orderId: string
  orderNumber: string
  unit: string
}

function unitLabel(invitation: GroupOrderInvitation, fallback: string): string {
  return invitation.productUnit ?? fallback
}

export function OrderInvitationsSection({
  orderId,
  orderNumber,
  unit,
}: OrderInvitationsSectionProps) {
  const loadInvitations = useCallback(
    () => listOrderInvitations(orderId),
    [orderId],
  )
  const { data, loading, error, reload, setData } = useApiData<
    GroupOrderInvitation[]
  >(loadInvitations, [])

  const [inviteOpen, setInviteOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [candidates, setCandidates] = useState<InvitationCandidate[]>([])
  const [candidatesLoading, setCandidatesLoading] = useState(false)
  const [candidatesError, setCandidatesError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!inviteOpen) return
    let cancelled = false

    const timer = window.setTimeout(() => {
      setCandidatesLoading(true)
      setCandidatesError(null)
      searchInvitationCandidates(orderId, query)
        .then((result) => {
          if (cancelled) return
          setCandidates(result)
          setSelectedId((current) =>
            current && result.some((item) => item.id === current)
              ? current
              : null,
          )
        })
        .catch((caught: unknown) => {
          if (cancelled) return
          setCandidates([])
          setCandidatesError(
            getErrorMessage(
              caught,
              'Daftar UMKM tidak dapat dimuat. Silakan coba lagi.',
            ),
          )
        })
        .finally(() => {
          if (!cancelled) setCandidatesLoading(false)
        })
    }, 250)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [inviteOpen, orderId, query])

  function openInviteModal() {
    setQuery('')
    setCandidates([])
    setCandidatesLoading(true)
    setCandidatesError(null)
    setSelectedId(null)
    setMessage('')
    setInviteError(null)
    setNotice(null)
    setInviteOpen(true)
  }

  function closeInviteModal() {
    if (sending) return
    setInviteOpen(false)
    setInviteError(null)
  }

  async function handleSendInvitation() {
    if (sending) return
    if (!selectedId) {
      setInviteError('Pilih UMKM yang ingin diundang terlebih dahulu.')
      return
    }
    const trimmed = message.trim()
    if (trimmed.length > 500) {
      setInviteError('Pesan maksimal 500 karakter.')
      return
    }

    setSending(true)
    setInviteError(null)
    try {
      const created = await createInvitation(orderId, {
        inviteeBusinessId: selectedId,
        ...(trimmed ? { message: trimmed } : {}),
      })
      setData((prev) => [created, ...prev])
      setInviteOpen(false)
      setNotice(
        `Undangan terkirim ke ${created.inviteeBusinessName ?? 'UMKM tujuan'}. Undangan muncul di daftar Undangan Masuk mereka.`,
      )
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : ''
      setInviteError(
        getErrorMessage(caught, 'Gagal mengirim undangan. Silakan coba lagi.'),
      )
      if (
        code === 'INVITATION_ALREADY_PENDING' ||
        code === 'ALREADY_PARTICIPANT' ||
        code === 'SELF_INVITATION' ||
        code === 'BUSINESS_NOT_FOUND'
      ) {
        setSelectedId(null)
        await reload()
      }
    } finally {
      setSending(false)
    }
  }

  async function handleCancel(invitation: GroupOrderInvitation) {
    if (cancellingId) return
    setCancellingId(invitation.id)
    setActionError(null)
    setNotice(null)
    try {
      const updated = await cancelInvitation(invitation.id)
      setData((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      )
      if (updated.groupOrderStatus !== 'finalized') {
        setNotice('Undangan dibatalkan. Draft tidak berubah.')
      }
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : ''
      setActionError(
        getErrorMessage(
          caught,
          'Gagal membatalkan undangan. Silakan coba lagi.',
        ),
      )
      if (code === 'INVITATION_NOT_PENDING' || code === 'INVITATION_NOT_FOUND') {
        await reload()
      }
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <section
      aria-labelledby="order-invitations-heading"
      className="overflow-hidden rounded-xl border border-line bg-surface"
    >
      <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <h2
            id="order-invitations-heading"
            className="text-base font-bold text-ink"
          >
            Undangan UMKM
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            Undang UMKM lain masuk ke draft ini. Bila diterima, draft dihitung
            ulang dan semua peserta harus menyetujui ulang.
          </p>
        </div>
        <Button
          className="shrink-0 self-start sm:self-auto"
          onClick={openInviteModal}
        >
          <UserPlus className="size-4" aria-hidden="true" />
          Undang UMKM
        </Button>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        {notice && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800"
          >
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{notice}</span>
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
            Memuat undangan...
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
                  'Daftar undangan tidak dapat dimuat. Silakan coba lagi.',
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
          <div className="rounded-xl border border-dashed border-line bg-canvas px-4 py-5">
            <p className="text-sm font-semibold text-ink">
              Belum ada undangan terkirim
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              Gunakan tombol Undang UMKM untuk mengajak UMKM lain bergabung ke
              draft {orderNumber}. Undangan yang belum direspons dapat
              dibatalkan tanpa mengubah draft.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {data.map((invitation) => {
              const isPending = invitation.status === 'pending'
              const isCancelling = cancellingId === invitation.id
              const inviteeName = invitation.inviteeBusinessName ?? 'UMKM'
              return (
                <li
                  key={invitation.id}
                  className="rounded-xl border border-line bg-canvas/70 p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-semibold break-words text-ink">
                        {inviteeName}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        Diundang oleh{' '}
                        <span className="font-semibold text-ink">
                          {invitation.inviterBusinessName ?? 'UMKM'}
                        </span>
                        {invitation.inviterUserName
                          ? ` (${invitation.inviterUserName})`
                          : ''}{' '}
                        · {formatDateTime(invitation.createdAt)}
                      </p>
                      {invitation.status === 'accepted' &&
                        invitation.acceptedQuantity !== null && (
                          <p className="mt-1 text-xs text-muted tabular-nums">
                            Diterima sebanyak {invitation.acceptedQuantity}{' '}
                            {unitLabel(invitation, unit)} ·{' '}
                            {formatRupiah(invitation.totalAmount)}
                          </p>
                        )}
                    </div>
                    <StatusBadge
                      status={invitation.status}
                      className="shrink-0 self-start"
                    />
                  </div>

                  {invitation.message && (
                    <p className="mt-3 border-l-2 border-brand-light pl-3 text-sm leading-relaxed text-ink">
                      “{invitation.message}”
                    </p>
                  )}

                  {isPending && (
                    <div className="mt-4 flex justify-end">
                      <Button
                        variant="danger"
                        onClick={() => {
                          void handleCancel(invitation)
                        }}
                        disabled={isCancelling}
                      >
                        {isCancelling ? (
                          <LoaderCircle
                            className="size-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle className="size-4" aria-hidden="true" />
                        )}
                        {isCancelling ? 'Membatalkan...' : 'Batalkan'}
                      </Button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <Modal
        open={inviteOpen}
        onClose={closeInviteModal}
        size="lg"
        title={`Undang UMKM ke ${orderNumber}`}
        description="Cari dan pilih UMKM tujuan, lalu tambahkan pesan opsional. Undangan berlaku sampai direspons."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeInviteModal}
              disabled={sending}
            >
              Batal
            </Button>
            <Button
              onClick={() => {
                void handleSendInvitation()
              }}
              disabled={sending || !selectedId}
            >
              {sending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              {sending ? 'Mengirim...' : 'Kirim Undangan'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <TextField
            id="invite-candidate-search"
            label="Cari UMKM"
            hint="Ketik nama UMKM atau jenis usaha."
            type="search"
            placeholder="Contoh: Konveksi atau Tas"
            value={query}
            disabled={sending}
            onChange={(event) => {
              setQuery(event.target.value)
              setCandidatesLoading(true)
              setCandidatesError(null)
              if (inviteError) setInviteError(null)
            }}
          />

          <div>
            <p className="text-sm font-semibold text-ink">Pilih UMKM tujuan</p>
            <div className="mt-1.5 max-h-64 overflow-y-auto rounded-lg border border-line bg-canvas p-2">
              {candidatesLoading ? (
                <div
                  role="status"
                  className="flex items-center gap-2.5 px-2.5 py-3 text-sm text-muted"
                >
                  <LoaderCircle
                    className="size-4 animate-spin text-brand"
                    aria-hidden="true"
                  />
                  Memuat kandidat UMKM...
                </div>
              ) : candidatesError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
                >
                  <CircleAlert
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{candidatesError}</span>
                </div>
              ) : candidates.length === 0 ? (
                <div className="flex items-start gap-2.5 px-2.5 py-3 text-sm text-muted">
                  <Search
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {query.trim()
                      ? 'Tidak ada UMKM yang cocok atau masih bisa diundang.'
                      : 'Semua UMKM yang tersedia sudah menjadi peserta atau sudah diundang.'}
                  </span>
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {candidates.map((candidate) => {
                    const active = candidate.id === selectedId
                    return (
                      <li key={candidate.id}>
                        <button
                          type="button"
                          aria-pressed={active}
                          disabled={sending}
                          onClick={() => {
                            setSelectedId(candidate.id)
                            if (inviteError) setInviteError(null)
                          }}
                          className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                            active
                              ? 'border-brand bg-brand-light font-semibold text-brand-dark'
                              : 'border-transparent bg-surface text-ink hover:border-brand-accent/40 hover:bg-brand-light/40'
                          }`}
                        >
                          <span className="min-w-0 break-words">
                            {candidate.name}
                          </span>
                          <span className="shrink-0 text-xs font-normal text-muted">
                            {candidate.businessType}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>

          <TextareaField
            id="invite-message"
            label="Pesan (opsional)"
            hint="Maksimal 500 karakter. Jelaskan kebutuhan atau ajakan bergabung."
            maxLength={500}
            rows={3}
            value={message}
            disabled={sending}
            onChange={(event) => {
              setMessage(event.target.value)
              if (inviteError) setInviteError(null)
            }}
          />

          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-relaxed text-amber-900">
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>
              Mengirim undangan tidak mengubah draft. Setelah UMKM tujuan
              menerima undangan dan mengisi jumlahnya, draft menjadi versi baru
              dan semua peserta—termasuk pengundang—harus menyetujui ulang
              sebelum finalisasi.
            </p>
          </div>

          {inviteError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              <CircleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{inviteError}</span>
            </div>
          )}
        </div>
      </Modal>
    </section>
  )
}
