import { ArrowRight, CircleAlert, LogIn, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { AuthLayout } from '../../components/layout/AuthLayout'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/FormFields'
import { DEMO_PASSWORD } from '../../data/dummy'
import { useApp } from '../../store/AppContext'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface FieldErrors {
  email?: string
  password?: string
}

export default function LoginPage() {
  const { login, currentAccount, demoAccounts } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)

  if (currentAccount) {
    return <Navigate to="/app/dashboard" replace />
  }

  function validate(): FieldErrors {
    const nextErrors: FieldErrors = {}
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      nextErrors.email = 'Email wajib diisi.'
    } else if (!emailPattern.test(trimmedEmail)) {
      nextErrors.email = 'Format email belum benar.'
    }
    if (!password) {
      nextErrors.password = 'Password wajib diisi.'
    }
    return nextErrors
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    setFormError(null)
    if (nextErrors.email || nextErrors.password) return

    const result = login(email, password)
    if (!result.ok) {
      setFormError(result.error)
      return
    }
    navigate('/app/dashboard', { replace: true })
  }

  function handleDemoLogin(demoEmail: string) {
    setErrors({})
    setFormError(null)
    const result = login(demoEmail, DEMO_PASSWORD)
    if (!result.ok) {
      setFormError(result.error)
      return
    }
    navigate('/app/dashboard', { replace: true })
  }

  return (
    <AuthLayout>
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-brand uppercase">
          Masuk akun
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">
          Selamat datang kembali
        </h1>
        <p className="mt-2 text-base text-muted">
          Masuk untuk mengelola kebutuhan, draft group order, dan persetujuan
          UMKM Anda.
        </p>
      </div>

      <form noValidate onSubmit={handleSubmit} className="mt-8 space-y-5">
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

        <TextField
          id="login-email"
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="nama@usaha.id"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (errors.email) {
              setErrors((prev) => ({ ...prev, email: undefined }))
            }
          }}
          error={errors.email}
          required
        />

        <TextField
          id="login-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Masukkan password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            if (errors.password) {
              setErrors((prev) => ({ ...prev, password: undefined }))
            }
          }}
          error={errors.password}
          required
        />

        <Button type="submit" className="w-full">
          <LogIn className="size-4" aria-hidden="true" />
          Masuk
        </Button>
      </form>

      <p className="mt-5 text-sm text-muted">
        Belum punya akun?{' '}
        <Link
          to="/register"
          className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline"
        >
          Daftar sebagai UMKM
        </Link>
      </p>

      <section
        aria-labelledby="demo-login-heading"
        className="mt-8 border-t border-line pt-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="demo-login-heading"
            className="text-sm font-bold text-ink"
          >
            Akun demo
          </h2>
          <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-muted">
            Password: {DEMO_PASSWORD}
          </span>
        </div>
        <p className="mt-2 text-sm text-muted">
          Pilih UMKM demo untuk langsung masuk dan mencoba alur yang berbeda.
        </p>
        <div className="mt-3 grid gap-2">
          {demoAccounts.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => handleDemoLogin(account.email)}
              className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3.5 py-2.5 text-left transition-colors hover:border-brand-accent/50 hover:bg-brand-light/50"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-ink">
                  Masuk sebagai {account.businessName}
                </span>
                <span className="block truncate text-xs text-muted">
                  {account.ownerName} · {account.email}
                </span>
              </span>
              <ArrowRight
                className="size-4 shrink-0 text-brand"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
        <p className="mt-3 flex items-start gap-2 text-xs text-muted">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-brand-accent"
            aria-hidden="true"
          />
          Data demo disimpan di browser ini agar alur dapat dilanjutkan.
        </p>
      </section>
    </AuthLayout>
  )
}
