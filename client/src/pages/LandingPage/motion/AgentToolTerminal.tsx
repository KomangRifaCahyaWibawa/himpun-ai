import { Bot, Clock3, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { formatRupiah } from '../../../utils/format'
import { scenario } from '../scenario'

function buildAgentSteps() {
  const product = scenario.product
  const unit = product.unit
  return [
    {
      tool: 'get_business_needs',
      label: 'Mengambil kebutuhan UMKM',
      summary: `3 kebutuhan aktif dari ${scenario.participantCount} UMKM untuk ${product.name}.`,
    },
    {
      tool: 'find_matching_products',
      label: 'Mencocokkan produk & spesifikasi',
      summary: `${scenario.participantCount} kebutuhan cocok: ${product.size}, ${product.material}, satuan ${unit}.`,
    },
    {
      tool: 'calculate_group_order',
      label: 'Menghitung kebutuhan kolektif',
      summary: `Total ${scenario.totalQuantity} ${unit}: ${scenario.participants
        .map((item) => `${item.name} ${item.quantity}`)
        .join(', ')}.`,
    },
    {
      tool: 'compare_supplier_prices',
      label: 'Membandingkan harga supplier',
      summary: `${scenario.bestQuote?.supplierName ?? 'Supplier terpilih'} terendah: ${formatRupiah(scenario.unitPrice)}/${unit} untuk tier ${scenario.bestQuote?.minQuantity ?? 400}–${scenario.bestQuote?.maxQuantity ?? 599} ${unit}.`,
    },
    {
      tool: 'create_order_draft',
      label: 'Membuat draft group order',
      summary: `Draft ${scenario.draftNumber} dibuat: ${scenario.totalQuantity} × ${formatRupiah(scenario.unitPrice)} = ${formatRupiah(scenario.totalAmount)}. Menunggu persetujuan ${scenario.participantCount} UMKM.`,
    },
  ]
}

const AGENT_STEPS = buildAgentSteps()
const STEP_INTERVAL_MS = 520

export function AgentToolTerminal({ reduced }: { reduced: boolean }) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [revealedCount, setRevealedCount] = useState(0)
  const [runId, setRunId] = useState(0)
  const [autoStarted, setAutoStarted] = useState(reduced)
  const total = AGENT_STEPS.length
  const shownCount = reduced ? total : revealedCount

  // Mulai otomatis saat kartu masuk viewport; jika sudah dilewati, tampilkan semua.
  useEffect(() => {
    if (reduced || autoStarted) return
    const element = cardRef.current
    if (!element) return
    let frame = 0

    const check = () => {
      frame = 0
      const rect = element.getBoundingClientRect()
      const viewportHeight =
        window.innerHeight || document.documentElement.clientHeight || 1
      if (rect.bottom <= 0) {
        setRevealedCount(total)
        setAutoStarted(true)
        return
      }
      if (rect.top <= viewportHeight * 0.82 && rect.bottom > 0) {
        setRevealedCount(0)
        setAutoStarted(true)
        setRunId((id) => id + 1)
      }
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check)
    }

    check()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [autoStarted, reduced, total])

  // Animasi baris tool call berurutan + tombol putar ulang.
  useEffect(() => {
    if (reduced || runId === 0) return
    const timers = AGENT_STEPS.map((_, index) =>
      window.setTimeout(
        () => setRevealedCount(index + 1),
        260 + index * STEP_INTERVAL_MS,
      ),
    )
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [reduced, runId, total])

  const replay = () => {
    setRevealedCount(0)
    setAutoStarted(true)
    setRunId((id) => id + 1)
  }

  return (
    <div
      ref={cardRef}
      className="overflow-hidden rounded-2xl border border-white/10 bg-surface text-ink shadow-[0_32px_70px_-36px_rgba(0,0,0,0.65)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand-dark">
            <Bot className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">Jejak tool calling</p>
            <p className="mt-0.5 text-xs text-muted">
              {scenario.product.name} · {scenario.totalQuantity}{' '}
              {scenario.product.unit}
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] leading-none font-semibold whitespace-nowrap text-amber-800">
          <Clock3 className="size-3.5" aria-hidden="true" />
          Menunggu persetujuan
        </span>
      </div>

      <ol className="divide-y divide-line">
        {AGENT_STEPS.map((step, index) => {
          const shown = index < shownCount
          return (
            <li
              key={step.tool}
              className={`flex gap-3 px-5 py-3.5 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                shown
                  ? 'translate-y-0 opacity-100'
                  : 'translate-y-1.5 opacity-0'
              }`}
              aria-hidden={!shown}
            >
              <span
                className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md text-[11px] font-extrabold transition-colors ${
                  shown
                    ? 'bg-brand text-white'
                    : 'bg-brand-light text-brand-dark'
                }`}
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="text-sm font-semibold text-ink">{step.label}</p>
                  <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-muted">
                    {step.tool}
                  </code>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {step.summary}
                </p>
              </div>
            </li>
          )
        })}
      </ol>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-canvas/70 px-5 py-2.5">
        <p className="inline-flex items-center gap-2 font-mono text-[11px] text-muted">
          <span
            className="terminal-cursor inline-block size-2 rounded-[1px] bg-brand-accent"
            aria-hidden="true"
          />
          {shownCount >= total
            ? `${total} tool selesai · menunggu persetujuan`
            : `Memanggil tool ${shownCount + 1}/${total}...`}
        </p>
        <button
          type="button"
          onClick={replay}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-bold text-brand-dark transition-colors hover:border-brand-accent/40 hover:bg-brand-light"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Putar ulang simulasi
        </button>
      </div>

      <div className="flex flex-col gap-1 border-t border-line bg-canvas px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs text-muted">
            Total draft · {scenario.totalQuantity} {scenario.product.unit} ×{' '}
            {formatRupiah(scenario.unitPrice)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            Belum dapat difinalisasi sebelum {scenario.participantCount}/
            {scenario.participantCount} peserta setuju.
          </p>
        </div>
        <p className="text-lg font-extrabold tracking-tight whitespace-nowrap text-ink tabular-nums">
          {formatRupiah(scenario.totalAmount)}
        </p>
      </div>
    </div>
  )
}
