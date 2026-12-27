export const WF_CYCLE_SECONDS = 16

export type WfPhase = 0 | 1 | 2 | 3

export interface WfState {
  phase: WfPhase
  bubbles: number
  flow: boolean
  count: number
  targetReached: boolean
  priceDropped: boolean
  approvals: number
  approvalsDone: boolean
  shipping: boolean
}

export const WF_PHASE_SHORT = [
  'Ajukan kebutuhan',
  'Aliran & penyatuan',
  'Harga grosir & setuju',
  'Pengiriman supplier',
] as const

export function wfSnapshotAt(seconds: number): WfState {
  const t = ((seconds % WF_CYCLE_SECONDS) + WF_CYCLE_SECONDS) % WF_CYCLE_SECONDS
  const phase: WfPhase = t >= 11 ? 3 : t >= 7 ? 2 : t >= 3 ? 1 : 0
  const approvals = t >= 9.35 ? 3 : t >= 8.75 ? 2 : t >= 8.15 ? 1 : 0
  const count = t >= 6.1 ? 500 : t >= 4.8 ? 250 : t >= 3.5 ? 100 : 0
  const bubbles = t >= 2.2 ? 3 : t >= 1.45 ? 2 : t >= 0.7 ? 1 : 0
  return {
    phase,
    bubbles,
    flow: t >= 3 && t < 7,
    count,
    targetReached: t >= 6.35,
    priceDropped: t >= 7.45,
    approvals,
    approvalsDone: approvals === 3,
    shipping: t >= 11,
  }
}

export const WF_INITIAL_STATE = wfSnapshotAt(0)
export const WF_STATIC_STATE = wfSnapshotAt(12.5)

export const WF_PHASE_PREVIEW: Record<WfPhase, WfState> = {
  0: wfSnapshotAt(2.5),
  1: wfSnapshotAt(5.8),
  2: wfSnapshotAt(10.2),
  3: wfSnapshotAt(12.5),
}

export function wfStateKey(state: WfState): string {
  return [
    state.phase,
    state.bubbles,
    state.flow,
    state.count,
    state.targetReached,
    state.priceDropped,
    state.approvals,
    state.shipping,
  ].join('|')
}

export interface WfShop {
  id: 'senja' | 'pagi' | 'kita'
  name: string
  cx: number
  bubble: string
  dot: string
  label: string
  path: string
  rideMs: number
}

export const WF_SHOPS: readonly WfShop[] = [
  {
    id: 'senja',
    name: 'Kopi Senja',
    cx: 142,
    bubble: '+100 pcs',
    dot: 'var(--color-warning)',
    label: 'Kopi Senja, kedai UMKM pemilik 100 pcs gelas. Arahkan untuk detail pesanan.',
    path: 'M 90 190 C 58 226 76 288 140 320',
    rideMs: 2300,
  },
  {
    id: 'pagi',
    name: 'Kopi Pagi',
    cx: 360,
    bubble: '+150 pcs',
    dot: 'var(--color-brand-accent)',
    label: 'Kopi Pagi, kedai UMKM pemilik 150 pcs gelas. Arahkan untuk detail pesanan.',
    path: 'M 360 242 C 334 256 386 258 360 272',
    rideMs: 1300,
  },
  {
    id: 'kita',
    name: 'Kopi Kita',
    cx: 578,
    bubble: '+250 pcs',
    dot: 'var(--color-brand)',
    label: 'Kopi Kita, kedai UMKM pemilik 250 pcs gelas. Arahkan untuk detail pesanan.',
    path: 'M 630 190 C 662 226 644 288 580 320',
    rideMs: 2300,
  },
] as const

export const WF_TOOLTIP = {
  senja: { title: 'Kopi Senja', detail: 'Butuh +100 pcs gelas, ikut pengadaan kolektif.' },
  pagi: { title: 'Kopi Pagi', detail: 'Butuh +150 pcs gelas, disatukan di Himpun Hub.' },
  kita: { title: 'Kopi Kita', detail: 'Butuh +250 pcs gelas, totalnya jadi 500 pcs.' },
  truck: { title: 'Truk Supplier', detail: 'Mengantar 500 pcs gelas ke tiga kedai UMKM.' },
} as const

export type WfSpot = keyof typeof WF_TOOLTIP

export interface WfShopVariant {
  awning: readonly [string, string]
  apron: string
  hair: string
  bun?: boolean
  beret?: boolean
  longHair?: boolean
  crate: string
}

export const WF_SHOP_VARIANTS: readonly WfShopVariant[] = [
  {
    awning: ['var(--color-warning)', 'var(--color-pixel-2)'],
    apron: 'var(--color-brand)',
    hair: 'var(--color-brand-dark)',
    bun: true,
    crate: 'var(--color-warning)',
  },
  {
    awning: ['var(--color-brand-accent)', 'var(--color-pixel-3)'],
    apron: 'var(--color-brand-dark)',
    hair: 'var(--color-brand)',
    beret: true,
    crate: 'var(--color-brand-accent)',
  },
  {
    awning: ['var(--color-brand)', 'var(--color-pixel-2)'],
    apron: 'var(--color-brand-accent)',
    hair: 'var(--color-forest)',
    longHair: true,
    crate: 'var(--color-pixel-4)',
  },
]
