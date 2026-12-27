import { Package, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { HeroWorkflowScene } from './HeroWorkflowScene'
import {
  WF_INITIAL_STATE,
  WF_PHASE_PREVIEW,
  WF_PHASE_SHORT,
  WF_STATIC_STATE,
  WF_TOOLTIP,
  wfSnapshotAt,
  wfStateKey,
  type WfPhase,
  type WfSpot,
  type WfState,
} from './heroWorkflowState'

const PHASE_TRACK_LABELS = ['Kebutuhan', 'Penyatuan', 'Grosir', 'Kirim']
const PHASE_FLOW_CAPTIONS = [
  '3 kebutuhan masuk',
  'Menuju Himpun Hub',
  'Harga grosir terkunci',
  'Truk mengantar',
]

function useWorkflowState(active: boolean, reduced: boolean): WfState {
  const [state, setState] = useState<WfState>(WF_INITIAL_STATE)

  useEffect(() => {
    if (reduced || !active) return
    const start = performance.now()
    let lastKey = wfStateKey(WF_INITIAL_STATE)
    const timer = window.setInterval(() => {
      const next = wfSnapshotAt((performance.now() - start) / 1000)
      const key = wfStateKey(next)
      if (key !== lastKey) {
        lastKey = key
        setState(next)
      }
    }, 80)
    return () => window.clearInterval(timer)
  }, [active, reduced])

  return reduced ? WF_STATIC_STATE : state
}

interface HeroWorkflowProps {
  active: boolean
  reduced: boolean
}

export function HeroWorkflow({ active, reduced }: HeroWorkflowProps) {
  const liveState = useWorkflowState(active, reduced)
  const [pinnedPhase, setPinnedPhase] = useState<WfPhase | null>(null)
  const state =
    pinnedPhase !== null ? WF_PHASE_PREVIEW[pinnedPhase] : liveState
  const phase = state.phase
  const [hoverSpot, setHoverSpot] = useState<WfSpot | null>(null)
  const [focusSpot, setFocusSpot] = useState<WfSpot | null>(null)
  const activeSpot = hoverSpot ?? focusSpot
  const tooltip = activeSpot ? WF_TOOLTIP[activeSpot] : null

  return (
    <figure
      className="hero-workflow relative mx-auto flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_28px_70px_-42px_rgba(15,41,30,0.55)]"
      data-phase={state.phase}
      data-flow={state.flow}
      data-target={state.targetReached}
      data-dropped={state.priceDropped}
      data-shipping={state.shipping}
    >
      <div className="relative aspect-[4/3] w-full lg:aspect-[6/5]">
        <HeroWorkflowScene
          state={state}
          activeSpot={activeSpot}
          onEnter={setHoverSpot}
          onLeave={(spot) =>
            setHoverSpot((current) => (current === spot ? null : current))
          }
          onFocus={setFocusSpot}
          onBlur={(spot) =>
            setFocusSpot((current) => (current === spot ? null : current))
          }
        />

        <div
          role="tooltip"
          aria-hidden="true"
          data-open={activeSpot !== null}
          className="wf-tooltip pointer-events-none absolute top-2 left-1/2 z-10 w-max max-w-[calc(100%-1rem)] rounded-xl border border-brand-accent/30 bg-surface/95 px-2.5 py-1.5 text-center text-[10px] leading-snug text-ink shadow-[0_10px_28px_-14px_rgba(15,41,30,0.45)] backdrop-blur-sm sm:text-[11px]"
        >
          {tooltip && (
            <>
              <strong className="font-bold text-brand-dark">{tooltip.title}</strong>
              <span className="text-muted"> · {tooltip.detail}</span>
            </>
          )}
        </div>
      </div>

      <div className="relative z-10 border-t border-line bg-surface/95 px-3 py-3 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase sm:text-[11px]">
            Fase pengadaan
          </p>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              pinnedPhase !== null
                ? 'bg-amber-50 text-amber-800'
                : 'bg-brand-light/70 text-brand-dark'
            }`}
          >
            {pinnedPhase !== null
              ? `Fase ${pinnedPhase + 1} dijeda`
              : 'Klik fase untuk jeda'}
          </span>
        </div>

        <div
          className="mt-2 grid grid-cols-4 gap-1.5"
          role="group"
          aria-label="Pilih fase animasi pengadaan"
        >
          {WF_PHASE_SHORT.map((fullLabel, index) => {
            const isActive = index === phase
            return (
              <button
                key={fullLabel}
                type="button"
                aria-label={`Fase ${index + 1}: ${fullLabel}`}
                aria-pressed={isActive}
                onClick={() =>
                  setPinnedPhase((current) =>
                    current === index ? null : (index as WfPhase),
                  )
                }
                className={`flex flex-col gap-1.5 rounded-lg border px-1.5 py-1.5 text-left transition-colors ${
                  isActive
                    ? 'border-brand-accent/45 bg-brand-light/70 text-brand-dark'
                    : 'border-line bg-canvas/70 text-muted hover:border-brand-accent/30 hover:text-brand-dark'
                }`}
              >
                <span className="flex items-center gap-1">
                  <span className="text-[10px] font-extrabold tabular-nums">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-line">
                    <span
                      className={`block h-full origin-left rounded-full bg-brand-accent transition-transform duration-500 ${
                        index <= phase ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </span>
                </span>
                <span className="text-[10px] leading-none font-bold sm:text-[11px]">
                  {PHASE_TRACK_LABELS[index]}
                </span>
              </button>
            )
          })}
        </div>

        <div
          aria-hidden="true"
          data-active-phase={phase}
          className="hero-mini-flow mt-2.5 flex items-center gap-2.5 rounded-xl border border-line bg-canvas/80 px-3 py-2"
        >
          <div className="relative h-5 w-[74px] shrink-0 overflow-hidden">
            <div className="hero-mini-boxes absolute inset-y-0 left-0 flex items-center gap-1">
              {[0, 1, 2].map((box) => (
                <Package key={box} className="hero-mini-box size-4 shrink-0 text-brand" />
              ))}
            </div>
          </div>
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-line">
            <span className="hero-mini-fill block h-full origin-left rounded-full bg-brand-accent" />
          </div>
          <Truck className="hero-mini-truck size-4 shrink-0 text-brand-dark" />
          <span className="hidden text-[11px] font-semibold whitespace-nowrap text-brand-dark sm:inline">
            {PHASE_FLOW_CAPTIONS[phase]}
          </span>
        </div>
      </div>

      <figcaption className="sr-only">
        Animasi berulang alur pengadaan kolektif Himpun: tiga kedai UMKM, Kopi
        Senja, Kopi Pagi, dan Kopi Kita, mengajukan kebutuhan 100, 150, dan 250
        pcs gelas. Barang mengalir ke Himpun Hub AI Agent, total 500 pcs, harga
        grosir terkunci Rp 800 per pcs, hemat Rp 75.000 dari belanja terpisah,
        lalu disetujui 3 dari 3 UMKM dan truk supplier mengantar pesanan.
        Pembagian biaya adil untuk semua peserta.
      </figcaption>
    </figure>
  )
}
