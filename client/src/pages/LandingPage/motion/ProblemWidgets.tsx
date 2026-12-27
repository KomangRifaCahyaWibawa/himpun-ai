import { Check, RefreshCw, RotateCw, ScanSearch } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { seedData } from '../../../data/dummy'
import { formatRupiah, getInitials } from '../../../utils/format'
import { getBestQuote, getSupplierQuotes } from '../../../utils/pricing'
import { scenario } from '../scenario'
import { useReducedMotion } from './useReducedMotion'

const supplierRefs = seedData.suppliers.map(({ id, name }) => ({ id, name }))

const PRICE_PLANS = [100, 250, 500].map((quantity) => {
  const best = getBestQuote(
    getSupplierQuotes(
      seedData.supplierPrices,
      scenario.product.id,
      supplierRefs,
      quantity,
    ),
  )
  return {
    quantity,
    unitPrice: best?.unitPrice ?? 0,
    total: best?.total ?? 0,
    tier: best?.note ?? 'Data simulasi',
  }
})

function ApprovalWidget() {
  const [approvals, setApprovals] = useState<boolean[]>(() =>
    scenario.participants.map((participant) => participant.approved),
  )
  const approvedCount = approvals.filter(Boolean).length
  const allApproved = approvedCount === approvals.length

  return (
    <div className="widget-card" data-ready={allApproved}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="widget-kicker">Persetujuan UMKM</p>
          <p className="mt-0.5 text-sm font-bold text-ink">
            {approvedCount}/{approvals.length} sudah setuju
          </p>
        </div>
        {allApproved ? (
          <span key="ready" className="widget-ready widget-pop">
            Siap Finalisasi
            <Check className="size-3.5" aria-hidden="true" />
          </span>
        ) : (
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
            Menunggu
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        {scenario.participants.map((participant, index) => {
          const checked = approvals[index]
          return (
            <button
              key={participant.id}
              type="button"
              role="switch"
              aria-checked={checked}
              aria-label={`Persetujuan ${participant.name}`}
              onClick={() =>
                setApprovals((current) =>
                  current.map((value, itemIndex) =>
                    itemIndex === index ? !value : value,
                  ),
                )
              }
              className={`widget-toggle ${checked ? 'widget-toggle--on' : ''}`}
            >
              <span className="font-extrabold">
                {getInitials(participant.name)}
              </span>
              <span className="text-[10px] font-semibold opacity-80">
                {checked ? 'Setuju' : 'Tunggu'}
              </span>
            </button>
          )
        })}
      </div>
      <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
        Klik tiap token untuk simulasi. Semua peserta wajib setuju sebelum
        draft difinalisasi.
      </p>
    </div>
  )
}

function PriceDropWidget() {
  const [planIndex, setPlanIndex] = useState(0)
  const plan = PRICE_PLANS[planIndex]
  const nextPlan = PRICE_PLANS[(planIndex + 1) % PRICE_PLANS.length]

  return (
    <div className="widget-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="widget-kicker">Mini price drop</p>
          <p className="mt-0.5 text-sm font-bold text-ink">
            Harga supplier per unit
          </p>
        </div>
        <span className="rounded-full bg-brand-light px-2.5 py-1 text-[11px] font-bold text-brand-dark tabular-nums whitespace-nowrap">
          {plan.quantity} pcs
        </span>
      </div>

      <div className="mt-2.5 flex items-end justify-between gap-2">
        <p
          key={plan.quantity}
          className="widget-price-pop text-2xl leading-none font-extrabold tracking-tight text-brand-dark tabular-nums"
        >
          {formatRupiah(plan.unitPrice)}
          <span className="ml-1 text-xs font-semibold text-muted">/pcs</span>
        </p>
        <p className="pb-0.5 text-right text-[11px] leading-tight text-muted">
          Total {formatRupiah(plan.total)}
          <br />
          {plan.tier}
        </p>
      </div>

      <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
        {PRICE_PLANS.map((item, index) => (
          <span
            key={item.quantity}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              index <= planIndex ? 'bg-brand-accent' : 'bg-line'
            }`}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={() => setPlanIndex((index) => (index + 1) % PRICE_PLANS.length)}
        className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-canvas px-3 py-1.5 text-xs font-bold text-brand-dark transition-colors hover:border-brand-accent/40 hover:bg-brand-light"
      >
        <RotateCw className="size-3.5" aria-hidden="true" />
        Cek {nextPlan.quantity} pcs
      </button>
    </div>
  )
}

function MatchWidget() {
  const [pulseKey, setPulseKey] = useState(0)
  const reduced = useReducedMotion()

  return (
    <div className="widget-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="widget-kicker">AI match</p>
          <p className="mt-0.5 text-sm font-bold text-ink">Cocokkan spesifikasi</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-bold text-brand-dark">
          <ScanSearch className="size-3.5" aria-hidden="true" />
          PET 16 oz
        </span>
      </div>

      <div className="mt-3 flex items-center gap-3">
        <div
          key={pulseKey}
          className={`match-grid ${reduced ? 'match-grid--static' : ''}`}
          aria-hidden="true"
        >
          {Array.from({ length: 25 }, (_, index) => {
            const row = Math.floor(index / 5)
            const col = index % 5
            const hot = (row + col) % 3 === 0 || (row === 2 && col === 2)
            return (
              <span
                key={index}
                className={`match-dot ${hot ? 'match-dot--hot' : ''}`}
                style={{ '--dot-delay': `${((row * 2 + col * 3) % 7) * 0.11}s` } as CSSProperties}
              />
            )
          })}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs leading-relaxed text-muted">
            Tiga kedai butuh gelas PET 16 oz, satuan pcs.
          </p>
          <button
            type="button"
            onClick={() => setPulseKey((key) => key + 1)}
            className="mt-1.5 inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[11px] font-bold text-brand-dark hover:bg-cloud"
          >
            <RefreshCw className="size-3" aria-hidden="true" />
            Cocokkan ulang
          </button>
        </div>
      </div>
    </div>
  )
}

function StackWidget() {
  const bars = [34, 52, 44, 68, 58, 86]

  return (
    <div className="widget-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="widget-kicker">Tumpukan kolektif</p>
          <p className="mt-0.5 text-sm font-bold text-ink">
            {scenario.totalQuantity} pcs terkumpul
          </p>
        </div>
        <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800 tabular-nums">
          100+150+250
        </span>
      </div>

      <div className="stack-viz mt-4" aria-hidden="true">
        {bars.map((height, index) => (
          <span
            key={height}
            className="stack-bar"
            style={{ '--bar-h': `${height}%`, '--bar-i': index } as CSSProperties}
          />
        ))}
      </div>
      <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
        Arahkan kursor ke tumpukan untuk pantulan elastis.
      </p>
    </div>
  )
}

export function ProblemWidgets() {
  return (
    <div className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
      <ApprovalWidget />
      <PriceDropWidget />
      <MatchWidget />
      <StackWidget />
    </div>
  )
}
