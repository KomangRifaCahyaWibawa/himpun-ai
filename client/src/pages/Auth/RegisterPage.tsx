import { CircleAlert, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { SelectField, TextField } from '../../components/ui/FormFields'
import { useApp } from '../../store/AppContext'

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
  const { register, currentAccount } = useApp()
  const navigate = useNavigate()
  const [ownerName, setOwnerName] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [businessType, setBusinessType] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)

  if (currentAccount) {
    return <Navigate to="/app/dashboard" replace />
  }

  function clearError(field: keyof FieldErrors) {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  function validate(): FieldErrors {
    const nextErrors: FieldErrors = {}
    if (ownerName.trim().length < 2) {
      nextErrors.ownerName = 'Nama pemilik minimal 2 karakter.'
    }
    if (businessName.trim().length < 2) {
      nextErrors.businessName = 'Nama UMKM minimal 2 karakter.'
    }
    if (!businessType) {
      nextErrors.businessType = 'Pilih jenis usaha terlebih dahulu.'
    }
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    const result = register({
      ownerName,
      businessName,
      businessType,
      email,
      password,
    })
    if (!result.ok) {
      if (result.error.toLowerCase().includes('email')) {
        setErrors((prev) => ({ ...prev, email: result.error }))
      } else {
        setFormError(result.error)
      }
      return
    }
    navigate('/app/dashboard', { replace: true })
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
            Daftar UMKM
          </p>
        </div>
        <h1 className="mt-3 font-serif text-4xl leading-[1.02] tracking-[-0.01em] text-ink sm:text-5xl">
          Buat akun Himpun
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted">
          Satu akun untuk mengajukan kebutuhan, menjalankan AI Agent, dan
          menyetujui draft group order.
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
            02 · Akses akun
          </p>
          <div className="mt-4 space-y-5">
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
                required
              />
            </div>
          </div>
        </div>

        <Button type="submit" className="w-full">
          <UserPlus className="size-4" aria-hidden="true" />
          Buat Akun
        </Button>
      </form>

      <p className="mt-5 text-sm text-muted">
        Sudah punya akun?{' '}
        <Link
          to="/login"
          className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline"
        >
          Masuk di sini
        </Link>
      </p>
    </AuthLayout>
  )
}
