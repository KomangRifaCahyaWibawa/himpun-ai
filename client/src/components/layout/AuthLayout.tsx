import { CheckCircle2, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Brand } from '../shared/Brand'

const highlights = [
  'Kebutuhan beberapa UMKM digabung otomatis oleh AI Agent berdasarkan spesifikasi yang sama.',
  'Harga diambil dari data supplier—AI tidak mengarang harga atau nama supplier.',
  'Semua peserta harus setuju sebelum group order dapat difinalisasi.',
]

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-surface lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-dark p-10 text-white lg:flex xl:p-14">
        <Brand inverted />

        <div className="max-w-md">
          <p className="text-xs font-bold tracking-[0.18em] text-brand-light uppercase">
            Pengadaan kolektif untuk UMKM
          </p>
          <p className="mt-4 text-3xl leading-tight font-extrabold tracking-tight text-white xl:text-4xl">
            Kebutuhan kecil.
            <br />
            Daya beli lebih besar.
          </p>
          <p className="mt-4 text-base leading-relaxed text-green-100">
            Gabungkan kebutuhan dengan UMKM lain, temukan harga grosir dari data
            supplier, dan setujui draft bersama sebelum pesanan difinalisasi.
          </p>
          <ul className="mt-8 space-y-4">
            {highlights.map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-green-50">
                <CheckCircle2
                  className="mt-0.5 size-5 shrink-0 text-brand-light"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex max-w-md items-start gap-3 rounded-xl border border-white/15 bg-white/5 p-4 text-sm text-green-100">
          <ShieldCheck
            className="mt-0.5 size-5 shrink-0 text-brand-light"
            aria-hidden="true"
          />
          <p>
            Mode demo Phase 2: akun dan data tersimpan di browser Anda. Harga
            serta persetujuan berasal dari data simulasi.
          </p>
        </div>
      </aside>

      <main
        id="konten-utama"
        className="flex min-h-dvh min-w-0 flex-col px-4 py-8 sm:px-6 lg:justify-center lg:px-12 xl:px-20"
      >
        <div className="mb-8 lg:hidden">
          <Brand />
        </div>
        <div className="mx-auto w-full max-w-md">{children}</div>
        <p className="mx-auto mt-8 w-full max-w-md text-xs text-muted lg:mt-10">
          Dengan melanjutkan, Anda menggunakan data simulasi untuk demo produk.
        </p>
      </main>
    </div>
  )
}
