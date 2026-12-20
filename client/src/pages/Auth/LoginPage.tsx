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
        <div className="flex items-center gap-2">
          <span className="flex gap-[3px]" aria-hidden="true">
            <span className="size-1.5 rounded-[1px] bg-brand" />
            <span className="size-1.5 rounded-[1px] bg-pixel-3" />
          </span>
          <p className="text-xs font-bold tracking-[0.16em] text-brand uppercase">
            Masuk akun
          </p>
        </div>
        <h1 className="mt-3 font-serif text-4xl leading-[1.02] tracking-[-0.01em] text-ink sm:text-5xl">
          Selamat datang kembali
        </h1>
        <p className="mt-4 text-base leading-relaxed text-muted">
          Masuk untuk mengelola kebutuhan, draft group order, dan persetujuan
          UMKM Anda.
        </p>
      </div>

      <form noValidate onSubmit={handleSubmit} className="mt-8 space-y-5">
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
        className="mt-6 overflow-hidden rounded-2xl border border-line bg-surface"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2
            id="demo-login-heading"
            className="flex items-center gap-2 text-sm font-bold text-ink"
          >
            <span
              className="size-1.5 rounded-[1px] bg-brand"
              aria-hidden="true"
            />
            Akun demo
          </h2>
          <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-muted tabular-nums">
            Password: {DEMO_PASSWORD}
          </span>
        </div>
        <p className="px-5 pt-4 text-sm leading-relaxed text-muted">
          Pilih UMKM demo untuk langsung masuk dan mencoba alur yang berbeda.
        </p>
        <div className="mt-3 divide-y divide-line border-t border-line">
          {demoAccounts.map((account, index) => (
            <button
              key={account.email}
              type="button"
              onClick={() => handleDemoLogin(account.email)}
              className="group flex min-h-11 w-full items-center gap-3 px-5 py-3 text-left transition-colors duration-200 hover:bg-canvas focus-visible:-outline-offset-2 motion-reduce:transition-none"
            >
              <span
                className="w-4 shrink-0 text-[10px] font-bold text-muted tabular-nums"
                aria-hidden="true"
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-ink">
                  Masuk sebagai {account.businessName}
                </span>
                <span className="mt-0.5 block truncate text-xs text-muted">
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
        <p className="flex items-start gap-2 border-t border-line bg-canvas/70 px-5 py-3 text-xs leading-relaxed text-muted">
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
