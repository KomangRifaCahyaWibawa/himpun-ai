import {
  BadgeCheck,
  Bot,
  Check,
  CheckCircle2,
  ClipboardPlus,
  Clock3,
  ScanSearch,
  Scale,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { StatusBadge } from '../../../components/shared/StatusBadge'
import { formatRupiah, getInitials } from '../../../utils/format'
import { scenario } from '../scenario'
import { useReducedMotion } from './useReducedMotion'

interface StepMeta {
  number: string
  title: string
  panelTitle: string
  tool: string
  toolState: string
  done: boolean
  description: string
  icon: LucideIcon
}

const STEPS: StepMeta[] = [
  {
    number: '01',
    title: 'Kumpulkan Kebutuhan',
    panelTitle: 'Tiga kebutuhan aktif terkumpul',
    tool: 'get_business_needs',
    toolState: 'Selesai',
    done: true,
    description:
      'Tiga UMKM mengajukan kebutuhan gelas PET 16 oz dengan jumlah berbeda. Agent mencatat semuanya sebagai kebutuhan aktif.',
    icon: ClipboardPlus,
  },
  {
    number: '02',
    title: 'Cocokkan Spesifikasi',
    panelTitle: 'Spesifikasi sama untuk tiga UMKM',
    tool: 'find_matching_products',
    toolState: 'Selesai',
    done: true,
    description:
      'Agent hanya menggabungkan kebutuhan yang kategori, ukuran, bahan, dan satuannya sama persis.',
    icon: ScanSearch,
  },
  {
    number: '03',
    title: 'Bandingkan Supplier',
    panelTitle: 'CV Kemasan Nusantara jadi termurah',
    tool: 'compare_supplier_prices',
    toolState: 'Selesai',
    done: true,
    description:
      'Total 500 pcs masuk tier harga grosir. Harga ketiga supplier dibandingkan langsung dari data simulasi.',
    icon: Scale,
  },
  {
    number: '04',
    title: 'Gerbang Persetujuan Manusia',
    panelTitle: 'Draft GO-2026-003 menunggu persetujuan',
    tool: 'submit_approved_order',
    toolState: 'Belum dapat dijalankan',
    done: false,
    description:
      'Draft sudah tersusun, tetapi finalisasi menunggu persetujuan semua peserta. Saat ini baru 2 dari 3 yang setuju.',
    icon: ShieldCheck,
  },
]

function StepToolBar({ step }: { step: StepMeta }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-canvas/70 px-5 py-2.5">
      <code className="font-mono text-[11px] text-ink">{step.tool}</code>
      <span
        className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
          step.done ? 'text-green-800' : 'text-amber-800'
        }`}
      >
        {step.done ? (
          <Check className="size-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Clock3 className="size-3.5 shrink-0" aria-hidden="true" />
        )}
        {step.toolState}
      </span>
    </div>
  )
}

function StepBody({ stepIndex }: { stepIndex: number }) {
  const { product, participants, quotes, bestQuote } = scenario

  if (stepIndex === 0) {
    return (
      <div>
        <div className="space-y-2.5">
          {participants.map((participant) => (
            <div
              key={participant.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/60 px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-light text-xs font-extrabold text-brand-dark"
                  aria-hidden="true"
                >
                  {getInitials(participant.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">
                    {participant.name}
                  </p>
                  <p className="text-xs text-muted">Kebutuhan aktif</p>
                </div>
              </div>
              <p className="shrink-0 text-sm font-bold tabular-nums whitespace-nowrap text-ink">
                {participant.quantity}{' '}
                <span className="font-medium text-muted">{product.unit}</span>
              </p>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 text-sm">
          <span className="text-muted">Total kebutuhan terkumpul</span>
          <span className="font-extrabold tabular-nums whitespace-nowrap text-brand-dark">
            {scenario.totalQuantity} {product.unit}
          </span>
        </div>
      </div>
    )
  }

  if (stepIndex === 1) {
    const specs = [
      ['Kategori', product.category],
      ['Ukuran', product.size],
      ['Bahan', product.material],
      ['Satuan', product.unit],
    ]
    return (
      <div>
        <div className="flex items-start gap-3 rounded-xl border border-line bg-canvas/60 p-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-forest text-white">
            <ScanSearch className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">{product.name}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {product.description}
            </p>
          </div>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line">
          {specs.map(([label, value]) => (
            <div key={label} className="bg-surface px-4 py-3">
              <dt className="text-[11px] font-semibold tracking-wider text-muted uppercase">
                {label}
              </dt>
              <dd className="mt-0.5 text-sm font-bold text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-brand-light/60 px-3.5 py-2.5 text-xs leading-relaxed font-semibold text-brand-dark">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          Tiga kebutuhan cocok pada ukuran, bahan, kategori, dan satuan yang
          sama.
        </p>
      </div>
    )
  }

  if (stepIndex === 2) {
    return (
      <div>
        <ul className="space-y-2.5">
          {quotes.map((quote) => {
            const isBest = quote.supplierId === bestQuote?.supplierId
            const available = quote.unitPrice !== null && quote.total !== null
            return (
              <li
                key={quote.supplierId}
                className={`rounded-xl border px-4 py-3.5 ${
                  isBest
                    ? 'border-brand-accent/50 bg-brand-light/50'
                    : 'border-line bg-canvas/60'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      {quote.supplierName}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">
                      {quote.note}
                      {available
                        ? ` · ${formatRupiah(quote.unitPrice ?? 0)}/${product.unit}`
                        : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={`text-sm font-extrabold tabular-nums whitespace-nowrap ${
                        isBest ? 'text-brand-dark' : 'text-ink'
                      }`}
                    >
                      {available ? formatRupiah(quote.total ?? 0) : '—'}
                    </p>
                    {isBest ? (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold text-brand-dark">
                        <BadgeCheck className="size-3.5" aria-hidden="true" />
                        Termurah
                      </p>
                    ) : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 text-sm">
          <span className="text-muted">
            {scenario.totalQuantity} {product.unit} ×{' '}
            {formatRupiah(scenario.unitPrice)}
          </span>
          <span className="font-extrabold tabular-nums whitespace-nowrap text-brand-dark">
            {formatRupiah(scenario.totalAmount)}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="overflow-hidden rounded-xl border border-line bg-canvas/60">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-3.5">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">
              Draft group order
            </p>
            <p className="mt-0.5 text-sm font-extrabold text-ink">
              {scenario.draftNumber}
            </p>
          </div>
          <StatusBadge status="pending_approval" />
        </div>
        <ul className="divide-y divide-line">
          {participants.map((participant) => (
            <li
              key={participant.id}
              className="flex items-center justify-between gap-3 px-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="flex size-7 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-[10px] font-bold text-ink"
                  aria-hidden="true"
                >
                  {getInitials(participant.name)}
                </span>
                <span className="truncate text-sm font-medium text-ink">
                  {participant.name}
                </span>
              </div>
              {participant.approved ? (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-green-800">
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Disetujui
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-amber-800">
                  <Clock3 className="size-4" aria-hidden="true" />
                  Menunggu
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-amber-900">
              {scenario.approvedCount} dari {scenario.participantCount} peserta
              sudah setuju
            </p>
            <p className="mt-1 text-xs leading-relaxed text-amber-800">
              Pesanan belum dapat difinalisasi selama persetujuan yang diwajibkan
              belum lengkap.
            </p>
          </div>
          <span className="shrink-0 text-lg font-extrabold tabular-nums text-amber-900">
            {scenario.approvedCount}/{scenario.participantCount}
          </span>
        </div>
      </div>
    </div>
  )
}

function WorkspaceHeader({ activeStep }: { activeStep: number }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/70 px-5 py-4">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-forest text-white">
          <Bot className="size-4.5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-bold text-ink">Meja kerja pengadaan</p>
          <p className="text-xs text-muted">
            Langkah {activeStep + 1} dari {STEPS.length}
          </p>
        </div>
      </div>
      <div
        className="flex items-center gap-1.5"
        role="img"
        aria-label={`Progres langkah ${activeStep + 1} dari ${STEPS.length}`}
      >
        {STEPS.map((step, index) => (
          <span
            key={step.number}
            className={`h-1.5 w-6 rounded-full ${
              index <= activeStep ? 'bg-brand' : 'bg-line'
            }`}
          />
        ))}
      </div>
    </div>
  )
}

function StaticProcurementSteps() {
  return (
    <ol className="space-y-10">
      {STEPS.map((step, index) => {
        const Icon = step.icon
        return (
          <li
            key={step.number}
            className="relative border-l-2 border-brand-light pl-5 sm:pl-6"
          >
            <span
              className="absolute top-0 -left-[13px] flex size-6 items-center justify-center rounded-full border-2 border-brand bg-surface text-[10px] font-extrabold text-brand"
              aria-hidden="true"
            >
              {index + 1}
            </span>
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-[0.16em] text-muted uppercase">
                  Langkah {step.number}
                </p>
                <h3 className="mt-0.5 font-serif text-2xl leading-tight text-ink sm:text-3xl">
                  {step.title}
                </h3>
              </div>
            </div>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
              {step.description}
            </p>
            <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_16px_40px_-32px_rgba(15,41,30,0.4)]">
              <StepToolBar step={step} />
              <div className="p-4 sm:p-5">
                <StepBody stepIndex={index} />
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function DesktopProcurementDeck() {
  const [activeStep, setActiveStep] = useState(0)
  const deckRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const deck = deckRef.current
    if (!deck) return
    const stepElements = Array.from(
      deck.querySelectorAll<HTMLElement>('[data-deck-step]'),
    )
    if (!stepElements.length) return

    let frame = 0
    let visible = true

    const compute = () => {
      frame = 0
      const line = window.innerHeight * 0.52
      let next = 0
      stepElements.forEach((element, index) => {
        if (element.getBoundingClientRect().top <= line) next = index
      })
      setActiveStep((current) => (current === next ? current : next))
    }

    const cancel = () => {
      if (frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
    }

    const schedule = () => {
      if (!visible || document.hidden || frame) return
      frame = requestAnimationFrame(compute)
    }

    const handleVisibility = () => {
      if (document.hidden) cancel()
      else schedule()
    }

    let observer: IntersectionObserver | undefined
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting)
          if (visible) schedule()
          else cancel()
        },
        { rootMargin: '10% 0px 10% 0px' },
      )
      observer.observe(deck)
    }

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    document.addEventListener('visibilitychange', handleVisibility)
    compute()

    return () => {
      cancel()
      observer?.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  return (
    <div
      ref={deckRef}
      className="grid grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] items-start gap-12 xl:gap-16"
    >
      <ol aria-label="Empat langkah pengadaan kolektif">
        {STEPS.map((step, index) => {
          const Icon = step.icon
          const active = index === activeStep
          return (
            <li
              key={step.number}
              data-deck-step
              aria-current={active ? 'step' : undefined}
              className="flex min-h-[56vh] flex-col justify-center py-10"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`h-0.5 w-12 origin-left rounded-full bg-brand transition-transform duration-500 ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
                <span
                  className={`text-xs font-bold tracking-[0.16em] uppercase transition-colors duration-300 ${
                    active ? 'text-brand' : 'text-muted/70'
                  }`}
                >
                  Langkah {step.number}
                </span>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-lg border transition-colors duration-300 ${
                    active
                      ? 'border-brand-light bg-brand-light text-brand-dark'
                      : 'border-line bg-surface text-muted'
                  }`}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3
                  className={`font-serif text-3xl leading-tight transition-colors duration-300 xl:text-4xl ${
                    active ? 'text-ink' : 'text-muted'
                  }`}
                >
                  {step.title}
                </h3>
              </div>
              <p
                className={`mt-3 max-w-md text-base leading-relaxed transition-colors duration-300 ${
                  active ? 'text-muted' : 'text-muted/75'
                }`}
              >
                {step.description}
              </p>
            </li>
          )
        })}
      </ol>

      <div className="sticky top-24">
        <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_24px_60px_-36px_rgba(15,41,30,0.45)]">
          <WorkspaceHeader activeStep={activeStep} />
          <div className="grid">
            {STEPS.map((step, index) => {
              const active = index === activeStep
              return (
                <article
                  key={step.number}
                  aria-hidden={!active}
                  inert={active ? undefined : true}
                  className={`col-start-1 row-start-1 bg-surface ${
                    active
                      ? 'deck-panel-active relative z-10'
                      : 'pointer-events-none invisible opacity-0'
                  }`}
                >
                  <div className="border-b border-line px-5 py-4 sm:px-6">
                    <p className="text-[11px] font-bold tracking-[0.16em] text-muted uppercase">
                      Langkah {step.number}
                    </p>
                    <h3 className="mt-1.5 text-lg leading-snug font-bold text-ink">
                      {step.panelTitle}
                    </h3>
                  </div>
                  <StepToolBar step={step} />
                  <div className="p-5 sm:p-6">
                    <StepBody stepIndex={index} />
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export function ProcurementStory() {
  const reduced = useReducedMotion()

  if (reduced) {
    return (
      <div className="mt-10 lg:mt-14">
        <StaticProcurementSteps />
      </div>
    )
  }

  return (
    <>
      <div className="mt-12 hidden lg:mt-16 lg:block">
        <DesktopProcurementDeck />
      </div>
      <div className="mt-10 lg:hidden">
        <StaticProcurementSteps />
      </div>
    </>
  )
}
