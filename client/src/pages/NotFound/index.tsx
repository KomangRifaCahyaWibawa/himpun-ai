import { ArrowLeft, LayoutDashboard } from 'lucide-react'
import { Link } from 'react-router'
import { Brand } from '../../components/shared/Brand'
import { buttonClassName } from '../../components/ui/buttonStyles'
import { useApp } from '../../store/AppContext'

export default function NotFoundPage() {
  const { currentAccount } = useApp()

  return (
    <main
      id="konten-utama"
      className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-12 text-center"
    >
      <Brand />
      <p className="mt-8 text-6xl font-extrabold tracking-tight text-brand sm:text-7xl">
        404
      </p>
      <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-3 max-w-md text-base text-muted">
        Alamat yang Anda buka tidak tersedia atau sudah dipindahkan. Periksa
        kembali tautannya, atau kembali ke halaman utama.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to="/" className={buttonClassName('secondary')}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Ke Beranda
        </Link>
        {currentAccount ? (
          <Link to="/app/dashboard" className={buttonClassName('primary')}>
            <LayoutDashboard className="size-4" aria-hidden="true" />
            Buka Dashboard
          </Link>
        ) : (
          <Link to="/login" className={buttonClassName('primary')}>
            Masuk
          </Link>
        )}
      </div>
    </main>
  )
}
