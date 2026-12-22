import { ShieldCheck } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { Brand } from '../shared/Brand'

const highlights = [
  'Kebutuhan beberapa UMKM digabung berdasarkan spesifikasi yang sama agar mencapai tier harga grosir.',
  'Harga diambil dari data supplier di database—bukan angka karangan.',
  'Semua peserta harus setuju sebelum group order dapat difinalisasi.',
]

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        Lewati ke konten utama
      </a>

      <aside
        aria-label="Tentang Himpun"
        className="relative hidden overflow-hidden bg-forest p-10 text-white lg:flex lg:flex-col xl:p-14"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -bottom-4 grid grid-cols-4 gap-1.5"
        >
          {Array.from({ length: 16 }, (_, index) => {
            const accent = index === 5 || index === 10 || index === 8
            return (
              <span
                key={index}
                className={`size-4 rounded-[2px] ${
                  accent ? 'bg-[#86EFAC]/15' : 'bg-white/[0.04]'
                }`}
              />
            )
          })}
        </div>

        <div className="relative z-10">
          <Brand inverted />
        </div>

        <div className="relative z-10 my-10 max-w-lg">
          <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-emerald-100/75 uppercase">
            <span className="flex gap-[3px]" aria-hidden="true">
              <span
                className="auth-pixel size-1.5 rounded-[1px] bg-[#86EFAC]"
                style={{ '--pixel-order': 0 } as CSSProperties}
              />
              <span
                className="auth-pixel size-1.5 rounded-[1px] bg-[#34D399]"
                style={{ '--pixel-order': 1 } as CSSProperties}
              />
            </span>
            Pengadaan kolektif untuk UMKM
          </p>
          <p className="mt-5 font-serif text-4xl leading-[1.02] tracking-[-0.01em] text-white xl:text-5xl">
            Kebutuhan kecil.
            <span className="block text-[#86EFAC] italic">
              Daya beli lebih besar.
            </span>
          </p>
          <p className="mt-5 max-w-md text-base leading-relaxed text-emerald-50/75">
            Gabungkan kebutuhan dengan UMKM lain, temukan harga grosir dari data
            supplier, dan setujui draft bersama sebelum pesanan difinalisasi.
          </p>

          <div
            aria-hidden="true"
            className="auth-rule mt-8 flex h-1 w-24 gap-0.5"
          >
            <span className="h-full flex-1 rounded-[1px] bg-[#86EFAC]" />
            <span className="h-full flex-1 rounded-[1px] bg-[#34D399]" />
            <span className="h-full flex-1 rounded-[1px] bg-[#059669]" />
          </div>

          <ul className="mt-7">
            {highlights.map((item, index) => (
              <li
                key={item}
                className="flex items-start gap-4 border-t border-white/10 py-4"
              >
                <span className="mt-0.5 text-[11px] font-bold tracking-[0.1em] text-[#86EFAC] tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="text-sm leading-relaxed text-emerald-50/80">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex max-w-md items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-emerald-50/75">
          <ShieldCheck
            className="mt-0.5 size-5 shrink-0 text-[#86EFAC]"
            aria-hidden="true"
          />
          <p>
            Akun dan sesi Anda diamankan oleh Supabase Auth. Data usaha,
            kebutuhan, dan persetujuan tersimpan di database Supabase.
          </p>
        </div>
      </aside>

      <main
        id="konten-utama"
        tabIndex={-1}
        className="flex min-h-dvh min-w-0 flex-col px-4 py-6 focus:outline-none sm:px-6 lg:justify-center lg:px-12 lg:py-10 xl:px-20"
      >
        <div className="mb-8 lg:hidden">
          <Brand />
        </div>
        <div className="mx-auto w-full max-w-md">{children}</div>
        <p className="mx-auto mt-8 w-full max-w-md text-xs leading-relaxed text-muted lg:mt-10">
          Dengan melanjutkan, data akun dan aktivitas usaha Anda disimpan di
          database Supabase.
        </p>
      </main>
    </div>
  )
}
