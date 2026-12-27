import {
  CircleDollarSign,
  Handshake,
  ReceiptText,
  type LucideIcon,
} from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'
import { formatRupiah } from '../../../utils/format'
import { scenario } from '../scenario'
import { gsap } from './gsap'
import { PixelSweepHeading } from './PixelSweepHeading'
import { useReducedMotion } from './useReducedMotion'

interface Benefit {
  icon: LucideIcon
  number: string
  title: string
  description: string
  tone: 'emerald' | 'teal' | 'amber'
  iconTone: string
  numberTone: string
  pixelTones: [string, string, string]
}

const BENEFITS: Benefit[] = [
  {
    icon: CircleDollarSign,
    number: '01',
    title: 'Harga dari data supplier, bukan karangan AI',
    description:
      'AI Agent membaca tier harga yang tercatat. Jika jumlah belum masuk tier mana pun, Agent menampilkan alternatif dan tidak memaksakan draft.',
    tone: 'emerald',
    iconTone: 'border-emerald-100 bg-emerald-50 text-brand-dark',
    numberTone: 'text-brand-accent',
    pixelTones: ['bg-emerald-200/80', 'bg-emerald-100', 'bg-emerald-50'],
  },
  {
    icon: Handshake,
    number: '02',
    title: 'Persetujuan manusia tetap wajib',
    description:
      'Draft tidak dapat difinalisasi sebelum semua peserta menyetujui. Penolakan wajib disertai alasan dan menghentikan pesanan.',
    tone: 'teal',
    iconTone: 'border-teal-100 bg-teal-50 text-teal-800',
    numberTone: 'text-teal-600',
    pixelTones: ['bg-teal-200/80', 'bg-teal-100', 'bg-teal-50'],
  },
  {
    icon: ReceiptText,
    number: '03',
    title: 'Rincian biaya yang bisa diverifikasi',
    description:
      'Setiap UMKM membayar sesuai jumlah kebutuhannya dengan harga unit yang sama. Total dan pembagian biaya ditampilkan terbuka.',
    tone: 'amber',
    iconTone: 'border-amber-100 bg-amber-50 text-amber-800',
    numberTone: 'text-amber-600',
    pixelTones: ['bg-amber-200/80', 'bg-amber-100', 'bg-amber-50'],
  },
]

const CARD_FAN = [
  { start: { x: 150, y: 42, rot: -7, scale: 0.93 }, end: { x: -4, y: 0, rot: -1.6, scale: 1 } },
  { start: { x: 0, y: -6, rot: 4, scale: 0.95 }, end: { x: 0, y: -8, rot: 1, scale: 1 } },
  { start: { x: -150, y: 46, rot: 6, scale: 0.93 }, end: { x: 4, y: 2, rot: -1.2, scale: 1 } },
]

const STICKERS = [
  {
    label: 'Data Supplier',
    tone: 'border-emerald-200 bg-emerald-50 text-brand-dark',
    dot: 'bg-brand-accent',
    pos: 'top-[1%] right-[2%]',
    rot: 4,
    from: { x: -70, y: 60, rot: -12, scale: 0.82 },
  },
  {
    label: '3/3 UMKM Setuju',
    tone: 'border-teal-200 bg-teal-50 text-teal-900',
    dot: 'bg-teal-400',
    pos: 'top-[8%] right-[25%]',
    rot: -4,
    from: { x: -18, y: 70, rot: 10, scale: 0.84 },
  },
  {
    label: `Hemat ${formatRupiah(scenario.savings)}`,
    tone: 'border-amber-200 bg-amber-50 text-amber-900',
    dot: 'bg-amber-300',
    pos: 'top-[27%] right-[4%]',
    rot: -5,
    from: { x: -62, y: -28, rot: 12, scale: 0.82 },
  },
  {
    label: 'Draft Aman',
    tone: 'border-lime-200 bg-lime-50 text-lime-900',
    dot: 'bg-lime-400',
    pos: 'top-[33%] right-[27%]',
    rot: 6,
    from: { x: -8, y: -24, rot: -9, scale: 0.84 },
  },
] as const

export function BenefitsShowcase() {
  const stageRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useLayoutEffect(() => {
    if (reduced) return
    const stage = stageRef.current
    if (!stage) return

    const mm = gsap.matchMedia()

    // Desktop: 3 kartu + sticker mengumpul lalu mekar (fan-out) ter-scrub scroll.
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const cards = gsap.utils.toArray<HTMLElement>('.fan-item', stage)
      cards.forEach((card, index) => {
        const fan = CARD_FAN[index]
        if (!fan) return
        gsap.fromTo(
          card,
          {
            '--fan-x': `${fan.start.x}px`,
            '--fan-y': `${fan.start.y}px`,
            '--fan-rot': `${fan.start.rot}deg`,
            '--fan-scale': fan.start.scale,
          },
          {
            '--fan-x': `${fan.end.x}px`,
            '--fan-y': `${fan.end.y}px`,
            '--fan-rot': `${fan.end.rot}deg`,
            '--fan-scale': fan.end.scale,
            ease: 'none',
            scrollTrigger: {
              trigger: stage,
              start: 'top 80%',
              end: 'top 32%',
              scrub: 0.6,
            },
          },
        )
      })

      const stickers = gsap.utils.toArray<HTMLElement>('.fan-sticker', stage)
      stickers.forEach((sticker, index) => {
        const item = STICKERS[index]
        if (!item) return
        gsap.fromTo(
          sticker,
          {
            x: item.from.x,
            y: item.from.y,
            rotation: item.from.rot,
            scale: item.from.scale,
          },
          {
            x: 0,
            y: 0,
            rotation: item.rot,
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: stage,
              start: 'top 78%',
              end: 'top 30%',
              scrub: 0.7,
            },
          },
        )
      })
    })

    // Mobile <768px: kolom vertikal dengan stagger slide-in ringan.
    mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
      const items = gsap.utils.toArray<HTMLElement>('.fan-item', stage)
      gsap.from(items, {
        y: 18,
        opacity: 0,
        duration: 0.55,
        ease: 'power2.out',
        stagger: 0.08,
        immediateRender: false,
        scrollTrigger: {
          trigger: items[0] ?? stage,
          start: 'top 88%',
          once: true,
        },
      })
    })

    return () => mm.revert()
  }, [reduced])

  return (
    <section
      id="keunggulan"
      aria-labelledby="keunggulan-heading"
      className="scroll-mt-28 overflow-hidden border-b border-line bg-surface"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div ref={stageRef} className="relative">
          <div className="max-w-xl">
            <p className="flex items-center gap-2.5 text-xs font-bold tracking-[0.18em] text-brand uppercase">
              <span className="flex items-center gap-0.5" aria-hidden="true">
                <span className="size-1.5 bg-brand-accent" />
                <span className="size-1.5 bg-brand-accent/70" />
                <span className="size-1.5 bg-brand" />
              </span>
              Keunggulan
            </p>
            <PixelSweepHeading
              id="keunggulan-heading"
              className="mt-4 font-serif text-4xl leading-[1.05] tracking-[-0.01em] text-ink sm:text-5xl"
            >
              Harga grosir tanpa kehilangan kendali.
            </PixelSweepHeading>
            <p className="mt-5 text-base leading-relaxed text-muted">
              Tiga prinsip yang membedakan Himpun dari grup chat pengadaan atau
              chatbot biasa.
            </p>
          </div>

          {/* Sticker di mobile/tablet: deretan chip rapi tanpa overlap */}
          <ul
            aria-hidden="true"
            className="mt-5 flex flex-wrap gap-2 lg:hidden"
          >
            {STICKERS.map((sticker) => (
              <li
                key={sticker.label}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold shadow-[0_6px_16px_-12px_rgba(15,41,30,0.4)] ${sticker.tone}`}
              >
                <span className={`size-1.5 rounded-[1px] ${sticker.dot}`} />
                {sticker.label}
              </li>
            ))}
          </ul>

          {/* Sticker desktop: mengumpul lalu mekar mengelilingi judul */}
          <div aria-hidden="true" className="pointer-events-none hidden lg:block">
            {STICKERS.map((sticker) => (
              <span
                key={sticker.label}
                className={`fan-sticker absolute z-20 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold whitespace-nowrap shadow-[0_10px_24px_-16px_rgba(15,41,30,0.5)] ${sticker.tone} ${sticker.pos}`}
              >
                <span className={`size-1.5 rounded-[1px] ${sticker.dot}`} />
                {sticker.label}
              </span>
            ))}
          </div>

          <ul className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3 lg:mt-14 lg:gap-5">
            {BENEFITS.map((benefit) => {
              const Icon = benefit.icon
              return (
                <li key={benefit.title} className="fan-item min-w-0">
                  <article
                    data-tone={benefit.tone}
                    className="fan-card group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface p-5 shadow-[0_18px_44px_-36px_rgba(15,41,30,0.5)] sm:p-6"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute top-4 right-4 grid grid-cols-2 gap-1 opacity-80"
                    >
                      <span className={`size-2 rounded-[2px] ${benefit.pixelTones[0]}`} />
                      <span className={`size-2 rounded-[2px] ${benefit.pixelTones[2]}`} />
                      <span className={`size-2 rounded-[2px] ${benefit.pixelTones[1]}`} />
                      <span className={`size-2 rounded-[2px] ${benefit.pixelTones[0]}`} />
                    </span>
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex size-11 shrink-0 items-center justify-center rounded-xl border ${benefit.iconTone}`}
                      >
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span
                        className={`text-xs font-extrabold tracking-[0.18em] ${benefit.numberTone}`}
                      >
                        {benefit.number}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg leading-snug font-bold text-ink">
                      {benefit.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[15px]">
                      {benefit.description}
                    </p>
                  </article>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
