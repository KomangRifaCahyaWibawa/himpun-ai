import { useEffect, useState } from 'react'
import { HeroWorkflowScene } from './HeroWorkflowScene'
import {
  WF_INITIAL_STATE,
  WF_STATIC_STATE,
  WF_TOOLTIP,
  wfSnapshotAt,
  wfStateKey,
  type WfSpot,
  type WfState,
} from './heroWorkflowState'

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
  const state = useWorkflowState(active, reduced)
  const [hoverSpot, setHoverSpot] = useState<WfSpot | null>(null)
  const [focusSpot, setFocusSpot] = useState<WfSpot | null>(null)
  const activeSpot = hoverSpot ?? focusSpot
  const tooltip = activeSpot ? WF_TOOLTIP[activeSpot] : null

  return (
    <figure
      className="hero-workflow relative mx-auto aspect-[4/3] w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_28px_70px_-42px_rgba(15,41,30,0.55)] lg:aspect-square"
      data-phase={state.phase}
      data-flow={state.flow}
      data-target={state.targetReached}
      data-dropped={state.priceDropped}
      data-shipping={state.shipping}
    >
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

      <figcaption className="sr-only">
        Animasi berulang alur pengadaan kolektif Himpun: tiga kedai UMKM, Kopi
        Senja, Kopi Pagi, dan Kopi Kita, mengajukan kebutuhan 100, 150, dan 250
        pcs gelas. Barang mengalir ke Himpun Hub AI Agent, total 500 pcs, harga
        grosir terkunci Rp 800 per pcs atau hemat 46 persen, disetujui 3 dari 3
        UMKM, lalu truk supplier mengantar pesanan. Pembagian biaya adil untuk
        semua peserta.
      </figcaption>
    </figure>
  )
}
