import {
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  RefreshCw,
  UserPlus,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Brand } from '../../components/shared/Brand'
import { Button } from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/FormFields'
import { ApiError, getErrorMessage } from '../../services/api'
import { AuthFlowError, getAuthErrorMessage } from '../../services/auth'
import { useApp } from '../../store/AppContext'
import {
  isPageTransitioning,
  navigateWithTransition,
} from '../../transitions/pageTransition'
import { sanitizeReturnTo, withReturnTo } from '../../utils/returnTo'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const businessTypeOptions = [
  { value: 'Kedai Kopi', label: 'Kedai Kopi' },
  { value: 'Kafe', label: 'Kafe' },
  { value: 'Restoran / Rumah Makan', label: 'Restoran / Rumah Makan' },
  { value: 'Katering', label: 'Katering' },
  { value: 'Toko Kue / Bakery', label: 'Toko Kue / Bakery' },
  { value: 'Lainnya', label: 'Lainnya' },
]

interface FieldErrors {
  ownerName?: string
  businessName?: string
  businessType?: string
  email?: string
  password?: string
  confirmPassword?: string
}

export default function RegisterPage() {
  const {
    register,
    completeProfile,
    logout,
    authStatus,
    authError,
    user,
    retryAuth,
  } = useApp()
  const [searchParams] = useSearchParams()
  const returnTo = sanitizeReturnTo(searchParams.get('returnTo'))
  const [ownerName, setOwnerName] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [businessType, setBusinessType] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [formNotice, setFormNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  if (authStatus === 'loading') {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas px-4 text-center">
        <Brand />
        <div
          role="status"
          className="flex items-center gap-2 text-sm font-medium text-muted"
        >
          <LoaderCircle
            className="size-4 animate-spin text-brand"
            aria-hidden="true"
          />
          Memeriksa sesi Anda...
        </div>
      </div>
    )
  }

  if (authStatus === 'error') {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-12 text-center">
        <Brand />
        <div
          role="alert"
          className="mt-8 w-full max-w-md rounded-xl border border-red-200 bg-red-50 px-6 py-8"
        >
          <CircleAlert
            className="mx-auto size-8 text-red-600"
            aria-hidden="true"
          />
          <h1 className="mt-3 font-serif text-2xl text-ink">
            Gagal memeriksa sesi
          </h1>
          <p className="mt-2 text-sm text-red-800">
            {authError ?? 'Terjadi kesalahan saat menghubungi server.'}
          </p>
          <Button className="mt-5" onClick={retryAuth}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Coba lagi
          </Button>
        </div>
      </main>
    )
  }

  if (authStatus === 'authenticated' && !isPageTransitioning()) {
    return <Navigate to={returnTo ?? '/app/dashboard'} replace />
  }

  const completingProfile = authStatus === 'incomplete'
  const busy = submitting || loggingOut

  function clearError(field: keyof FieldErrors) {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  function validateProfile(): FieldErrors {
    const nextErrors: FieldErrors = {}
    const trimmedOwner = ownerName.trim()
    const trimmedBusiness = businessName.trim()
    if (trimmedOwner.length < 2) {
      nextErrors.ownerName = 'Nama pemilik minimal 2 karakter.'
    } else if (trimmedOwner.length > 120) {
      nextErrors.ownerName = 'Nama pemilik maksimal 120 karakter.'
    }
    if (trimmedBusiness.length < 2) {
      nextErrors.businessName = 'Nama UMKM minimal 2 karakter.'
    } else if (trimmedBusiness.length > 120) {
      nextErrors.businessName = 'Nama UMKM maksimal 120 karakter.'
    }
    if (!businessType) {
      nextErrors.businessType = 'Pilih jenis usaha terlebih dahulu.'
    }
    return nextErrors
  }

  function validateSignup(): FieldErrors {
    const nextErrors = validateProfile()
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      nextErrors.email = 'Email wajib diisi.'
    } else if (!emailPattern.test(trimmedEmail)) {
      nextErrors.email = 'Format email belum benar.'
    }
    if (password.length < 8) {
      nextErrors.password = 'Password minimal 8 karakter.'
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Ulangi password untuk konfirmasi.'
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Konfirmasi password belum sama.'
    }
    return nextErrors
  }

  function getFlowErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof ApiError) return error.message || fallback
    if (error instanceof AuthFlowError) return error.message
    return getAuthErrorMessage(error)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setFormError(null)
    setFormNotice(null)

    if (completingProfile) {
      const nextErrors = validateProfile()
      setErrors(nextErrors)
      if (nextErrors.ownerName || nextErrors.businessName || nextErrors.businessType) {
        return
      }
      setSubmitting(true)
      try {
        await completeProfile({
          ownerName: ownerName.trim(),
          businessName: businessName.trim(),
          businessType,
        })
        navigateWithTransition(returnTo ?? '/app/dashboard', { replace: true })
      } catch (error) {
        setFormError(
          getErrorMessage(
            error,
            'Gagal menyimpan profil usaha. Silakan coba lagi.',
          ),
        )
      } finally {
        setSubmitting(false)
      }
      return
    }

    const nextErrors = validateSignup()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      await register({
        ownerName: ownerName.trim(),
        businessName: businessName.trim(),
        businessType,
        email: email.trim(),
        password,
      })
      navigateWithTransition(returnTo ?? '/app/dashboard', { replace: true })
    } catch (error) {
      if (
        error instanceof AuthFlowError &&
        error.code === 'email_confirmation_required'
      ) {
        setFormNotice(error.message)
      } else {
        setFormError(
          getFlowErrorMessage(
            error,
            'Pendaftaran gagal. Silakan coba lagi.',
          ),
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSwitchAccount() {
    if (busy) return
    setLoggingOut(true)
    setFormError(null)
    try {
      await logout()
      navigateWithTransition(withReturnTo('/login', returnTo), { replace: true })
    } catch (error) {
      setFormError(getErrorMessage(error, 'Gagal keluar. Silakan coba lagi.'))
      setLoggingOut(false)
    }
  }

  return (
    <AuthLayout>
      <div>
        <div className="flex items-center gap-2">
          <span className="flex gap-[3px]" aria-hidden="true">
            <span className="size-1.5 rounded-[1px] bg-brand" />
            <span className="size-1.5 rounded-[1px] bg-pixel-3" />
          </span>
          <p className="text-xs font-bold tracking-[0.16em] text-brand uppercase">
            {completingProfile ? 'Lengkapi profil' : 'Daftar UMKM'}
          </p>
        </div>
        <h1 className="mt-3 font-serif text-4xl leading-[1.02] tracking-[-0.01em] text-ink sm:text-5xl">
          {completingProfile ? 'Lengkapi data usaha' : 'Buat akun Himpun'}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted">
          {completingProfile
            ? 'Akun Anda sudah aktif. Lengkapi data pemilik dan UMKM agar dapat menggunakan Himpun.'
            : 'Satu akun untuk mengajukan kebutuhan, memantau group order, dan menyetujui draft bersama UMKM lain.'}
        </p>
      </div>

      <form noValidate onSubmit={handleSubmit} className="mt-8 space-y-6">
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
        {formNotice && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-medium text-emerald-800"
          >
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{formNotice}</span>
          </div>
        )}

        <div
          role="group"
          aria-labelledby="register-business-group"
          className="border-t border-line pt-5"
        >
          <p
            id="register-business-group"
            className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-muted uppercase"
          >
            <span
              className="size-1.5 rounded-[1px] bg-brand"
              aria-hidden="true"
            />
            01 · Data pemilik & usaha
          </p>
          <div className="mt-4 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="register-owner"
                label="Nama pemilik"
                autoComplete="name"
                placeholder="Contoh: Rina Pratama"
                value={ownerName}
                onChange={(event) => {
                  setOwnerName(event.target.value)
                  clearError('ownerName')
                }}
                error={errors.ownerName}
                maxLength={120}
                disabled={busy}
                required
              />
              <TextField
                id="register-business"
                label="Nama UMKM"
                autoComplete="organization"
                placeholder="Contoh: Kopi Senja"
                value={businessName}
                onChange={(event) => {
                  setBusinessName(event.target.value)
                  clearError('businessName')
                }}
                error={errors.businessName}
                maxLength={120}
                disabled={busy}
                required
              />
            </div>

            <SelectField
              id="register-business-type"
              label="Jenis usaha"
              placeholder="Pilih jenis usaha"
              options={businessTypeOptions}
              value={businessType}
              onChange={(event) => {
                setBusinessType(event.target.value)
                clearError('businessType')
              }}
              error={errors.businessType}
              disabled={busy}
              required
            />
          </div>
        </div>

        <div
          role="group"
          aria-labelledby="register-account-group"
          className="border-t border-line pt-5"
        >
          <p
            id="register-account-group"
            className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-muted uppercase"
          >
            <span
              className="size-1.5 rounded-[1px] bg-brand"
              aria-hidden="true"
            />
            {completingProfile
              ? '02 · Akun terdaftar'
              : '02 · Akses akun'}
          </p>
          <div className="mt-4 space-y-5">
            {completingProfile ? (
              <TextField
                id="register-email"
                label="Email akun"
                type="email"
                value={user?.email ?? ''}
                hint="Email akun tidak dapat diubah di sini."
                readOnly
              />
            ) : (
              <>
                <TextField
                  id="register-email"
                  label="Email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="nama@usaha.id"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    clearError('email')
                  }}
                  error={errors.email}
                  disabled={busy}
                  required
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField
                    id="register-password"
                    label="Password"
                    type="password"
                    autoComplete="new-password"
                    hint="Minimal 8 karakter."
                    placeholder="Buat password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      clearError('password')
                    }}
                    error={errors.password}
                    disabled={busy}
                    required
                  />
                  <TextField
                    id="register-confirm-password"
                    label="Konfirmasi password"
                    type="password"
                    autoComplete="new-password"
                    hint="Ulangi password yang sama."
                    placeholder="Ulangi password"
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value)
                      clearError('confirmPassword')
                    }}
                    error={errors.confirmPassword}
                    disabled={busy}
                    required
                  />
                </div>
              </>
            )}
          </div>
        </div>

        <Button type="submit" className="w-full" disabled={busy}>
          {submitting ? (
            <LoaderCircle
              className="size-4 animate-spin"
              aria-hidden="true"
            />
          ) : (
            <UserPlus className="size-4" aria-hidden="true" />
          )}
          {completingProfile
            ? submitting
              ? 'Menyimpan profil...'
              : 'Simpan & Lanjutkan'
            : submitting
              ? 'Membuat akun...'
              : 'Buat Akun'}
        </Button>
      </form>

      {completingProfile ? (
        <p className="mt-5 flex flex-wrap items-center gap-x-2 text-sm text-muted">
          <span>Bukan akun Anda?</span>
          <button
            type="button"
            onClick={handleSwitchAccount}
            disabled={busy}
            className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? 'Keluar...' : 'Keluar dan gunakan akun lain'}
          </button>
        </p>
      ) : (
        <p className="mt-5 text-sm text-muted">
          Sudah punya akun?{' '}
          <Link
            to={withReturnTo('/login', returnTo)}
            className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline"
          >
            Masuk di sini
          </Link>
        </p>
      )}
    </AuthLayout>
  )
}
