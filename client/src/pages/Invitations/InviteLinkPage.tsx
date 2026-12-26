import {
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Hourglass,
  Link2,
  LoaderCircle,
  LogIn,
  ShieldCheck,
  TriangleAlert,
  UserPlus,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import {
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { Brand } from '../../components/shared/Brand'
import { Button } from '../../components/ui/Button'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { TextField, TextareaField } from '../../components/ui/FormFields'
import { Modal } from '../../components/ui/Modal'
import { ApiError, getErrorMessage } from '../../services/api'
import {
  acceptInvitationByToken,
  declineInvitationByToken,
  previewInvitationLink,
} from '../../services/invitations'
import { useApp } from '../../store/AppContext'
import type { InvitationLinkPreview } from '../../types'
import { formatDateTime } from '../../utils/format'
import { withReturnTo } from '../../utils/returnTo'

type Outcome =
  | {
      type: 'accepted'
      orderNumber: string
      acceptedQuantity: number
      unit: string
      draftVersion: number
    }
  | { type: 'declined'; orderNumber: string }

type NoticeTone = 'brand' | 'danger' | 'warning' | 'neutral'

const toneClassNames: Record<NoticeTone, string> = {
  brand: 'bg-brand-light text-brand-dark',
  danger: 'bg-red-100 text-red-700',
  warning: 'bg-amber-100 text-amber-800',
  neutral: 'bg-canvas text-muted',
}

function InviteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="border-b border-line bg-surface px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl items-center">
          <Brand />
        </div>
      </header>
      <main
        id="konten-utama"
        tabIndex={-1}
        className="flex flex-1 items-start justify-center px-4 py-8 focus:outline-none sm:px-6 sm:py-12"
      >
        <div className="w-full max-w-lg">{children}</div>
      </main>
    </div>
  )
}

interface NoticeCardProps {
  icon: LucideIcon
  title: string
  description: ReactNode
  tone?: NoticeTone
  children?: ReactNode
}

function NoticeCard({
  icon: Icon,
  title,
  description,
  tone = 'brand',
  children,
}: NoticeCardProps) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-6 text-center sm:p-8">
      <span
        className={`mx-auto flex size-12 items-center justify-center rounded-xl ${toneClassNames[tone]}`}
      >
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-serif text-3xl leading-tight tracking-[-0.01em] break-words text-ink sm:text-4xl">
        {title}
      </h1>
      <div className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
        {description}
      </div>
      {children && (
        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
          {children}
        </div>
      )}
    </section>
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

function SessionActions({ returnToPath }: { returnToPath: string }) {
  return (
    <>
      <Link
        to={withReturnTo('/login', returnToPath)}
        className={buttonClassName('primary', 'w-full sm:w-auto')}
      >
        <LogIn className="size-4" aria-hidden="true" />
        Masuk
      </Link>
      <Link
        to={withReturnTo('/register', returnToPath)}
        className={buttonClassName('secondary', 'w-full sm:w-auto')}
      >
        <UserPlus className="size-4" aria-hidden="true" />
        Daftar
      </Link>
    </>
  )
}

function LoggedOutNotice({
  preview,
  returnToPath,
}: {
  preview: InvitationLinkPreview
  returnToPath: string
}) {
  if (preview.status === 'expired') {
    return (
      <NoticeCard
        icon={Hourglass}
        tone="warning"
        title="Undangan sudah kedaluwarsa"
        description="Tautan undangan ini sudah melewati batas berlaku 72 jam. Masuk atau daftar untuk memeriksa undangan lain di akun Himpun Anda."
      >
        <SessionActions returnToPath={returnToPath} />
      </NoticeCard>
    )
  }
  if (preview.status === 'used') {
    return (
      <NoticeCard
        icon={ShieldCheck}
        tone="neutral"
        title="Tautan undangan sudah digunakan"
        description="Tautan undangan bersifat sekali pakai dan sudah tidak dapat digunakan lagi. Masuk atau daftar untuk memeriksa undangan lain di akun Himpun Anda."
      >
        <SessionActions returnToPath={returnToPath} />
      </NoticeCard>
    )
  }
  if (preview.status === 'cancelled') {
    return (
      <NoticeCard
        icon={XCircle}
        tone="neutral"
        title="Undangan telah dibatalkan"
        description="Pengundang telah membatalkan undangan ini. Masuk atau daftar untuk memeriksa undangan lain di akun Himpun Anda."
      >
        <SessionActions returnToPath={returnToPath} />
      </NoticeCard>
    )
  }
  return (
    <NoticeCard
      icon={Link2}
      title="Undangan group order Himpun"
      description="Anda menerima undangan untuk bergabung dalam draft group order bersama UMKM lain. Masuk atau daftar dengan akun UMKM untuk melihat detail dan merespons undangan ini."
    >
      <SessionActions returnToPath={returnToPath} />
    </NoticeCard>
  )
}

function NotAvailableNotice({
  preview,
  returnToPath,
}: {
  preview: InvitationLinkPreview
  returnToPath: string
}) {
  if (preview.status === 'expired') {
    return (
      <NoticeCard
        icon={Hourglass}
        tone="warning"
        title="Undangan sudah kedaluwarsa"
        description="Undangan ini berlaku 72 jam dan sudah melewati batas waktu. Minta pengundang membuat undangan baru bila Anda masih ingin bergabung."
      >
        <Link
          to="/app/dashboard"
          className={buttonClassName('primary', 'w-full sm:w-auto')}
        >
          Buka Dashboard
        </Link>
      </NoticeCard>
    )
  }
  if (preview.status === 'used') {
    return (
      <NoticeCard
        icon={ShieldCheck}
        tone="neutral"
        title="Tautan undangan sudah digunakan"
        description="Tautan undangan hanya dapat digunakan satu kali. Bila Anda sudah menerima undangan ini, draft group order dapat dilihat di menu Group Buying."
      >
        <Link
          to="/app/group-orders"
          className={buttonClassName('primary', 'w-full sm:w-auto')}
        >
          Buka Group Buying
        </Link>
      </NoticeCard>
    )
  }
  if (preview.status === 'cancelled') {
    return (
      <NoticeCard
        icon={XCircle}
        tone="neutral"
        title="Undangan telah dibatalkan"
        description="Pengundang telah membatalkan undangan ini sehingga tidak dapat diterima atau ditolak lagi."
      >
        <Link
          to="/app/invitations"
          className={buttonClassName('secondary', 'w-full sm:w-auto')}
        >
          Kembali ke Undangan
        </Link>
      </NoticeCard>
    )
  }
  if (preview.requiresProfile) {
    return (
      <NoticeCard
        icon={UserPlus}
        title="Lengkapi profil usaha terlebih dahulu"
        description="Undangan hanya dapat diterima atau ditolak setelah profil pemilik dan UMKM Anda lengkap."
      >
        <Link
          to={withReturnTo('/register?complete=1', returnToPath)}
          className={buttonClassName('primary', 'w-full sm:w-auto')}
        >
          Lengkapi Profil
        </Link>
      </NoticeCard>
    )
  }
  if (preview.reason === 'order_finalized') {
    return (
      <NoticeCard
        icon={Clock3}
        tone="neutral"
        title="Draft group order sudah selesai"
        description="Group order untuk undangan ini sudah difinalisasi sehingga tidak dapat menerima peserta baru."
      >
        <Link
          to="/app/group-orders"
          className={buttonClassName('secondary', 'w-full sm:w-auto')}
        >
          Lihat Group Buying
        </Link>
      </NoticeCard>
    )
  }
  if (preview.reason === 'self') {
    return (
      <NoticeCard
        icon={CircleAlert}
        tone="warning"
        title="Ini undangan dari UMKM Anda sendiri"
        description="Anda tidak dapat menerima undangan yang Anda buat sendiri. Bagikan tautan ini kepada UMKM lain yang ingin Anda ajak bergabung."
      >
        <Link
          to="/app/invitations?tab=outgoing"
          className={buttonClassName('secondary', 'w-full sm:w-auto')}
        >
          Buka Undangan Keluar
        </Link>
      </NoticeCard>
    )
  }
  if (preview.reason === 'already_participant') {
    return (
      <NoticeCard
        icon={ShieldCheck}
        tone="brand"
        title="Anda sudah menjadi peserta"
        description="UMKM Anda sudah tergabung dalam draft group order ini. Tidak perlu menerima undangan lagi; pantau draft dan persetujuan Anda di menu Group Buying atau Persetujuan."
      >
        <Link
          to="/app/group-orders"
          className={buttonClassName('primary', 'w-full sm:w-auto')}
        >
          Buka Group Buying
        </Link>
      </NoticeCard>
    )
  }
  if (preview.requiresLogin) {
    return (
      <NoticeCard
        icon={LogIn}
        tone="warning"
        title="Masuk untuk melanjutkan"
        description="Sesi Anda tidak dikenali. Silakan masuk kembali untuk melihat dan merespons undangan ini."
      >
        <SessionActions returnToPath={returnToPath} />
      </NoticeCard>
    )
  }
  return (
    <NoticeCard
      icon={CircleAlert}
      tone="warning"
      title="Undangan belum dapat diproses"
      description="Undangan ini sedang tidak dapat diterima atau ditolak. Silakan kembali ke halaman Undangan atau hubungi pengundang."
    >
      <Link
        to="/app/invitations"
        className={buttonClassName('secondary', 'w-full sm:w-auto')}
      >
        Buka Undangan
      </Link>
    </NoticeCard>
  )
}

export default function InviteLinkPage() {
  const params = useParams<{ token: string }>()
  const token = params.token ?? ''
  const returnToPath = `/invite/${encodeURIComponent(token)}`
  const {
    authStatus,
    authError,
    retryAuth,
    refreshPendingApprovals,
    refreshPendingInvitations,
  } = useApp()

  const [reloadKey, setReloadKey] = useState(0)
  const requestKey = `${authStatus}:${token}:${reloadKey}`
  const [previewResult, setPreviewResult] = useState<{
    key: string
    preview: InvitationLinkPreview | null
    error: unknown
  } | null>(null)
  const preview =
    previewResult?.key === requestKey ? previewResult.preview : null
  const error = previewResult?.key === requestKey ? previewResult.error : null
  const loading = !previewResult || previewResult.key !== requestKey

  const [quantity, setQuantity] = useState('')
  const [quantityError, setQuantityError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | null>(null)
  const [accepting, setAccepting] = useState(false)

  const [declineOpen, setDeclineOpen] = useState(false)
  const [declineReason, setDeclineReason] = useState('')
  const [declineError, setDeclineError] = useState<string | null>(null)
  const [declining, setDeclining] = useState(false)

  const [outcome, setOutcome] = useState<Outcome | null>(null)

  useEffect(() => {
    if (
      authStatus === 'loading' ||
      authStatus === 'incomplete' ||
      authStatus === 'error'
    ) {
      return
    }
    let active = true
    previewInvitationLink(token)
      .then((result) => {
        if (!active) return
        setPreviewResult({ key: requestKey, preview: result, error: null })
      })
      .catch((caught: unknown) => {
        if (!active) return
        setPreviewResult({ key: requestKey, preview: null, error: caught })
      })
    return () => {
      active = false
    }
  }, [authStatus, reloadKey, requestKey, token])

  if (authStatus === 'loading') {
    return (
      <InviteShell>
        <div
          role="status"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface px-6 py-14 text-center"
        >
          <LoaderCircle
            className="size-6 animate-spin text-brand"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-muted">
            Memeriksa sesi Anda...
          </p>
        </div>
      </InviteShell>
    )
  }

  if (authStatus === 'error') {
    return (
      <InviteShell>
        <NoticeCard
          icon={CircleAlert}
          tone="danger"
          title="Gagal memeriksa sesi"
          description={
            authError ?? 'Terjadi kesalahan saat menghubungi server.'
          }
        >
          <Button
            onClick={retryAuth}
            className="w-full sm:w-auto"
          >
            Coba lagi
          </Button>
        </NoticeCard>
      </InviteShell>
    )
  }

  if (authStatus === 'incomplete') {
    return (
      <Navigate
        to={withReturnTo('/register?complete=1', returnToPath)}
        replace
      />
    )
  }

  if (outcome) {
    if (outcome.type === 'accepted') {
      return (
        <InviteShell>
          <NoticeCard
            icon={CheckCircle2}
            tone="brand"
            title="Undangan berhasil diterima"
            description={
              <>
                Anda bergabung ke{' '}
                <span className="font-semibold text-ink">
                  {outcome.orderNumber}
                </span>{' '}
                sebanyak{' '}
                <span className="font-semibold text-ink">
                  {outcome.acceptedQuantity} {outcome.unit}
                </span>
                . Draft menjadi versi{' '}
                <span className="font-semibold text-ink">
                  {outcome.draftVersion}
                </span>{' '}
                dan seluruh peserta perlu menyetujui ulang sebelum dapat
                difinalisasi.
              </>
            }
          >
            <Link
              to="/app/approvals"
              className={buttonClassName('primary', 'w-full sm:w-auto')}
            >
              Lihat Persetujuan
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              to="/app/dashboard"
              className={buttonClassName('secondary', 'w-full sm:w-auto')}
            >
              Buka Dashboard
            </Link>
          </NoticeCard>
        </InviteShell>
      )
    }
    return (
      <InviteShell>
        <NoticeCard
          icon={XCircle}
          tone="neutral"
          title="Undangan ditolak"
          description={
            <>
              Anda telah menolak undangan untuk{' '}
              <span className="font-semibold text-ink">
                {outcome.orderNumber}
              </span>
              . Draft group order tidak berubah.
            </>
          }
        >
          <Link
            to="/app/dashboard"
            className={buttonClassName('primary', 'w-full sm:w-auto')}
          >
            Buka Dashboard
          </Link>
          <Link
            to="/app/invitations"
            className={buttonClassName('secondary', 'w-full sm:w-auto')}
          >
            Lihat Undangan Lain
          </Link>
        </NoticeCard>
      </InviteShell>
    )
  }

  if (loading) {
    return (
      <InviteShell>
        <div
          role="status"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface px-6 py-14 text-center"
        >
          <LoaderCircle
            className="size-6 animate-spin text-brand"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-muted">
            Memeriksa tautan undangan...
          </p>
        </div>
      </InviteShell>
    )
  }

  if (error || !preview) {
    const notFound =
      error instanceof ApiError &&
      (error.status === 404 || error.code === 'INVITATION_NOT_FOUND')
    if (notFound) {
      return (
        <InviteShell>
          <NoticeCard
            icon={CircleAlert}
            tone="neutral"
            title="Tautan undangan tidak ditemukan"
            description="Periksa kembali URL undangan atau minta tautan baru kepada pengundang. Tautan yang salah ketik atau sudah dihapus tidak dapat dibuka."
          >
            <Link
              to="/"
              className={buttonClassName('secondary', 'w-full sm:w-auto')}
            >
              Ke Beranda Himpun
            </Link>
          </NoticeCard>
        </InviteShell>
      )
    }
    return (
      <InviteShell>
        <NoticeCard
          icon={CircleAlert}
          tone="danger"
          title="Gagal memuat undangan"
          description={getErrorMessage(
            error,
            'Tautan undangan tidak dapat diperiksa. Periksa koneksi internet Anda lalu coba lagi.',
          )}
        >
          <Button
            onClick={() => setReloadKey((value) => value + 1)}
            className="w-full sm:w-auto"
          >
            Coba lagi
          </Button>
        </NoticeCard>
      </InviteShell>
    )
  }

  if (authStatus === 'anonymous') {
    return (
      <InviteShell>
        <LoggedOutNotice preview={preview} returnToPath={returnToPath} />
      </InviteShell>
    )
  }

  const invitation = preview.invitation

  if (preview.status !== 'valid' || !preview.canRespond || !invitation) {
    return (
      <InviteShell>
        <NotAvailableNotice preview={preview} returnToPath={returnToPath} />
      </InviteShell>
    )
  }

  const unit = invitation.productUnit ?? 'unit'

  async function handleAccept(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (accepting || declining) return
    const parsed = parsePositiveInteger(quantity)
    if (parsed === null) {
      setQuantityError(
        'Jumlah harus bilangan bulat antara 1 dan 1.000.000.',
      )
      return
    }
    setQuantityError(undefined)
    setFormError(null)
    setAccepting(true)
    try {
      const result = await acceptInvitationByToken(token, parsed)
      setOutcome({
        type: 'accepted',
        orderNumber: result.invitation.orderNumber,
        acceptedQuantity: result.invitation.acceptedQuantity ?? parsed,
        unit: result.invitation.productUnit ?? unit,
        draftVersion: result.order.draftVersion,
      })
      void refreshPendingApprovals()
      void refreshPendingInvitations()
    } catch (caught) {
      setFormError(getErrorMessage(caught, 'Gagal menerima undangan.'))
    } finally {
      setAccepting(false)
    }
  }

  async function handleDecline(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (declining || accepting) return
    if (declineReason.trim().length > 500) {
      setDeclineError('Alasan penolakan maksimal 500 karakter.')
      return
    }
    setDeclineError(null)
    setDeclining(true)
    try {
      const updated = await declineInvitationByToken(
        token,
        declineReason.trim() || undefined,
      )
      setOutcome({ type: 'declined', orderNumber: updated.orderNumber })
      setDeclineOpen(false)
      setDeclineReason('')
      void refreshPendingApprovals()
      void refreshPendingInvitations()
    } catch (caught) {
      setDeclineError(getErrorMessage(caught, 'Gagal menolak undangan.'))
    } finally {
      setDeclining(false)
    }
  }

  return (
    <InviteShell>
      <section className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <div className="flex items-center gap-2">
          <span className="flex gap-[3px]" aria-hidden="true">
            <span className="size-1.5 rounded-[1px] bg-brand" />
            <span className="size-1.5 rounded-[1px] bg-pixel-3" />
          </span>
          <p className="text-xs font-bold tracking-[0.16em] text-brand uppercase">
            Undangan Group Order
          </p>
        </div>
        <h1 className="mt-2 font-serif text-3xl leading-tight tracking-[-0.01em] break-words text-ink sm:text-4xl">
          {invitation.productName ?? 'Draft group order'}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {invitation.inviterBusinessName ?? 'UMKM lain'} mengundang UMKM Anda
          untuk bergabung dalam group order{' '}
          <span className="font-semibold text-ink">
            {invitation.orderNumber}
          </span>
          .
        </p>

        <dl className="mt-5 grid gap-3 rounded-xl border border-line bg-canvas p-4 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-xs text-muted">Nomor group order</dt>
            <dd className="mt-0.5 text-sm font-bold break-words text-ink">
              {invitation.orderNumber}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-muted">Produk</dt>
            <dd className="mt-0.5 text-sm font-bold break-words text-ink">
              {invitation.productName ?? 'Produk'}
            </dd>
          </div>
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-xs text-muted">Batas respons undangan</dt>
            <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-ink tabular-nums">
              <Clock3 className="size-4 shrink-0 text-brand" aria-hidden="true" />
              {formatDateTime(invitation.expiresAt)}
            </dd>
          </div>
        </dl>

        <form noValidate onSubmit={handleAccept} className="mt-5 space-y-4">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-medium text-red-700"
            >
              <CircleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{formError}</span>
            </div>
          )}

          <TextField
            id="invite-link-quantity"
            label={`Jumlah kebutuhan Anda (${unit})`}
            type="number"
            inputMode="numeric"
            min={1}
            max={1_000_000}
            step={1}
            placeholder="Contoh: 50"
            hint="Jumlah ini akan ditambahkan ke total draft group order."
            value={quantity}
            onChange={(event) => {
              setQuantity(event.target.value)
              if (quantityError) setQuantityError(undefined)
            }}
            error={quantityError}
            disabled={accepting || declining}
            required
          />

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm leading-relaxed text-amber-900">
            <TriangleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>
              Menerima undangan akan menambahkan UMKM Anda sebagai peserta,
              menghitung ulang total dan tier harga draft ke versi berikutnya,
              serta mengatur ulang persetujuan <strong>semua peserta</strong>{' '}
              menjadi Menunggu. Bila total melebihi tier harga tertinggi, Anda
              perlu menghubungi supplier.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button
              type="submit"
              disabled={accepting || declining}
              className="w-full sm:flex-1"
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
            <Button
              variant="danger"
              onClick={() => {
                if (accepting || declining) return
                setDeclineError(null)
                setDeclineOpen(true)
              }}
              disabled={accepting || declining}
              className="w-full sm:flex-1"
            >
              <XCircle className="size-4" aria-hidden="true" />
              Tolak
            </Button>
          </div>
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
            <ShieldCheck
              className="mt-0.5 size-3.5 shrink-0 text-brand"
              aria-hidden="true"
            />
            Undangan ini hanya dapat diproses oleh akun UMKM yang masuk dengan
            profil lengkap dan belum menjadi peserta group order.
          </p>
          <button type="submit" className="sr-only">
            Terima undangan
          </button>
        </form>
      </section>

      <Modal
        open={declineOpen}
        onClose={() => {
          if (declining) return
          setDeclineOpen(false)
          setDeclineError(null)
        }}
        title={`Tolak undangan ${invitation.orderNumber}?`}
        description={`${invitation.productName ?? 'Produk group order'} dari ${invitation.inviterBusinessName ?? 'UMKM lain'}`}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                if (declining) return
                setDeclineOpen(false)
                setDeclineError(null)
              }}
              disabled={declining}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              variant="danger-solid"
              onClick={() => {
                void handleDecline()
              }}
              disabled={declining}
              className="w-full sm:w-auto"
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
        <form noValidate onSubmit={handleDecline} className="space-y-4">
          {declineError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-medium text-red-700"
            >
              <CircleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{declineError}</span>
            </div>
          )}
          <p className="text-sm leading-relaxed text-muted">
            Undangan yang ditolak tidak dapat diterima kembali. Draft group
            order tidak berubah bila Anda menolak.
          </p>
          <TextareaField
            id="invite-link-decline-reason"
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
      </Modal>
    </InviteShell>
  )
}
