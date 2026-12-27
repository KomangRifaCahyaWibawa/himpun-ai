import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { WfEmblem } from './HeroWorkflowArt'
import { gsap } from './gsap'

const ROUTES = [
  {
    id: 'senja',
    d: 'M 196 148 C 280 148 340 160 442 194',
    tone: 'var(--color-pixel-3)',
  },
  {
    id: 'pagi',
    d: 'M 172 392 C 250 392 330 340 440 284',
    tone: 'var(--color-pixel-4)',
  },
  {
    id: 'kita',
    d: 'M 838 238 C 760 230 690 246 612 238',
    tone: 'var(--color-pixel-3)',
  },
] as const

const NODE_CELLS = [
  1, 0, 1, 1, 0,
  0, 1, 2, 1, 1,
  1, 2, 1, 0, 1,
  1, 1, 0, 2, 1,
  0, 1, 1, 1, 0,
]

function PixelNode({
  cx,
  cy,
  toneA,
  toneB,
}: {
  cx: number
  cy: number
  toneA: string
  toneB: string
}) {
  const cell = 9
  const gap = 3
  const total = 5 * cell + 4 * gap
  const originX = cx - total / 2
  const originY = cy - total / 2
  return (
    <g>
      <rect
        x={cx - 38}
        y={cy - 38}
        width="76"
        height="76"
        rx="18"
        fill="#0d2b1f"
        stroke="rgba(134,239,172,0.28)"
        strokeWidth="1.5"
      />
      {NODE_CELLS.map((value, index) => {
        if (value === 0) return null
        const row = Math.floor(index / 5)
        const col = index % 5
        return (
          <rect
            key={index}
            x={originX + col * (cell + gap)}
            y={originY + row * (cell + gap)}
            width={cell}
            height={cell}
            rx="2"
            fill={value === 1 ? toneA : toneB}
            opacity={value === 1 ? 0.95 : 0.75}
          />
        )
      })}
    </g>
  )
}

function MiniPackage() {
  return (
    <g transform="translate(-9 -9)">
      <rect
        x="1"
        y="2"
        width="16"
        height="15"
        rx="3.5"
        fill="var(--color-warning)"
        stroke="#081a12"
        strokeWidth="1.6"
      />
      <path d="M9 2 V17 M1 9.5 H17" stroke="#081a12" strokeWidth="1.4" opacity="0.55" />
      <rect x="3.5" y="4.5" width="4" height="3.5" rx="0.8" fill="#fff7ed" opacity="0.85" />
    </g>
  )
}

const DECOR_BLOCKS: Array<[number, number, number, number, string]> = [
  [52, 54, 14, 14, 'rgba(52,211,153,0.22)'],
  [74, 70, 8, 8, 'rgba(45,212,191,0.18)'],
  [286, 70, 12, 12, 'rgba(134,239,172,0.14)'],
  [310, 54, 7, 7, 'rgba(52,211,153,0.16)'],
  [720, 78, 14, 14, 'rgba(45,212,191,0.16)'],
  [744, 96, 8, 8, 'rgba(52,211,153,0.24)'],
  [956, 118, 12, 12, 'rgba(134,239,172,0.16)'],
  [978, 140, 7, 7, 'rgba(45,212,191,0.2)'],
  [300, 446, 12, 12, 'rgba(52,211,153,0.18)'],
  [324, 464, 8, 8, 'rgba(45,212,191,0.14)'],
  [696, 430, 14, 14, 'rgba(134,239,172,0.14)'],
  [722, 448, 8, 8, 'rgba(52,211,153,0.2)'],
  [952, 438, 12, 12, 'rgba(45,212,191,0.16)'],
  [974, 460, 7, 7, 'rgba(134,239,172,0.2)'],
  [486, 76, 8, 8, 'rgba(52,211,153,0.2)'],
  [546, 86, 6, 6, 'rgba(45,212,191,0.2)'],
]

const SHOP_LABELS = [
  {
    name: 'Kopi Senja',
    qty: '+100 pcs',
    dot: 'bg-amber-300',
    pos: 'top-[34%] left-[2%] sm:top-[33%] sm:left-[14.4%] sm:-translate-x-1/2',
  },
  {
    name: 'Kopi Pagi',
    qty: '+150 pcs',
    dot: 'bg-teal-300',
    pos: 'bottom-[4%] left-[2%] sm:bottom-[7%] sm:left-[12.3%] sm:-translate-x-1/2',
  },
  {
    name: 'Kopi Kita',
    qty: '+250 pcs',
    dot: 'bg-brand-accent',
    pos: 'top-[55%] right-[2%] sm:top-[57%] sm:right-auto sm:left-[84.6%] sm:-translate-x-1/2',
  },
] as const

export function AiNetworkOpening({ reduced }: { reduced: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (reduced) return
    const stage = stageRef.current
    if (!stage) return

    const mm = gsap.matchMedia()

    mm.add(
      '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
      () => {
        const scene = stage.querySelector<HTMLElement>('.ai-network-canvas')
        const frame = stage.querySelector<HTMLElement>('.ai-network-frame')
        if (!scene || !frame) return
        const routes = stage.querySelectorAll<SVGPathElement>('.ai-route')
        const labels = stage.querySelectorAll<HTMLElement>('.ai-node-label')

        // Kartu masuk viewport: sudah menampilkan emblem besar (tidak kosong sebelum pin).
        gsap.fromTo(
          frame,
          { y: 28, scale: 1.04, opacity: 0.55 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: stage,
              start: 'top 92%',
              end: 'top 84px',
              scrub: 0.5,
            },
          },
        )

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            start: 'top 84px',
            end: '+=120%',
            pin: true,
            scrub: 0.7,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        })

        tl.fromTo(
          scene,
          { scale: 1.55, opacity: 0.72 },
          { scale: 1, opacity: 1, ease: 'power2.out', duration: 0.72 },
          0,
        )
          .fromTo(
            routes,
            { opacity: 0.15 },
            {
              opacity: 0.85,
              duration: 0.36,
              stagger: 0.06,
              ease: 'power1.out',
            },
            0.12,
          )
          .fromTo(
            labels,
            { opacity: 0, y: 10 },
            {
              opacity: 1,
              y: 0,
              duration: 0.2,
              stagger: 0.05,
              ease: 'power2.out',
            },
            0.42,
          )
      },
    )

    // Mobile/tablet: tanpa pin, cukup zoom-in halus saat masuk layar.
    mm.add(
      '(max-width: 1023px) and (prefers-reduced-motion: no-preference)',
      () => {
        const scene = stage.querySelector<HTMLElement>('.ai-network-canvas')
        if (!scene) return
        gsap.fromTo(
          scene,
          { scale: 0.94, opacity: 0.55, y: 14 },
          {
            scale: 1,
            opacity: 1,
            y: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: stage,
              start: 'top 92%',
              end: 'top 48%',
              scrub: 0.5,
            },
          },
        )
      },
    )

    return () => mm.revert()
  }, [reduced])

  return (
    <div
      ref={stageRef}
      className="relative z-10 mx-auto w-full max-w-5xl px-4 pt-12 pb-2 sm:px-6 lg:pt-14 lg:pb-4"
    >
      <div className="ai-network-frame relative overflow-hidden rounded-3xl border border-white/10 shadow-[0_40px_100px_-52px_rgba(0,0,0,0.95)]">
        <div
          aria-hidden="true"
          className="ai-network-grid pointer-events-none absolute inset-0"
        />

        <div className="ai-network-canvas relative w-full origin-center will-change-transform">
          <svg
            viewBox="0 0 1040 520"
            className="block h-auto w-full"
            role="img"
            aria-label="Peta jaringan pengadaan simulasi: kebutuhan Kopi Senja 100 pcs, Kopi Pagi 150 pcs, dan Kopi Kita 250 pcs mengalir menuju Himpun Hub AI Procurement Agent untuk mencapai harga grosir 500 pcs."
          >
            <g aria-hidden="true">
              {DECOR_BLOCKS.map(([x, y, w, h, fill], index) => (
                <rect
                  key={index}
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx="1.5"
                  fill={fill}
                />
              ))}

              {ROUTES.map((route) => (
                <path
                  key={`halo-${route.id}`}
                  d={route.d}
                  fill="none"
                  stroke="rgba(52,211,153,0.14)"
                  strokeWidth="9"
                  strokeLinecap="round"
                />
              ))}
              {ROUTES.map((route) => (
                <path
                  key={`route-${route.id}`}
                  className="ai-route"
                  d={route.d}
                  fill="none"
                  stroke={route.tone}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray="10 12"
                />
              ))}

              {/* Himpun Hub */}
              <circle
                cx="520"
                cy="238"
                r="92"
                fill="rgba(5,150,105,0.14)"
                stroke="var(--color-pixel-3)"
                strokeWidth="2"
                strokeDasharray="4 8"
                opacity="0.85"
              />
              <circle
                cx="520"
                cy="238"
                r="72"
                fill="#0d2b1f"
                stroke="rgba(134,239,172,0.35)"
                strokeWidth="1.5"
              />
              <WfEmblem x={476} y={194} size={88} />

              <PixelNode
                cx={150}
                cy={128}
                toneA="var(--color-warning)"
                toneB="var(--color-pixel-2)"
              />
              <PixelNode
                cx={128}
                cy={392}
                toneA="var(--color-brand-accent)"
                toneB="var(--color-pixel-3)"
              />
              <PixelNode
                cx={880}
                cy={238}
                toneA="var(--color-pixel-4)"
                toneB="var(--color-pixel-2)"
              />

              {/* Paket mini bergerak menuju hub */}
              {ROUTES.map((route, routeIndex) => (
                <g key={`rider-${route.id}`}>
                  <g
                    className="ai-package"
                    style={
                      {
                        offsetPath: `path("${route.d}")`,
                        '--ai-delay': `${routeIndex * 0.55}s`,
                        '--ai-duration': `${3.6 + routeIndex * 0.5}s`,
                      } as CSSProperties
                    }
                  >
                    <MiniPackage />
                  </g>
                  {routeIndex !== 1 ? (
                    <g
                      className="ai-package"
                      style={
                        {
                          offsetPath: `path("${route.d}")`,
                          '--ai-delay': `${1.6 + routeIndex * 0.4}s`,
                          '--ai-duration': `${4.2 + routeIndex * 0.4}s`,
                        } as CSSProperties
                      }
                    >
                      <MiniPackage />
                    </g>
                  ) : null}
                </g>
              ))}
            </g>
          </svg>
        </div>

        {/* Label HTML agar tetap terbaca di mobile */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          <span className="absolute top-3 left-3 rounded-full border border-white/10 bg-[#081a12]/70 px-2.5 py-1 text-[9px] font-bold tracking-[0.14em] text-pixel-3 uppercase backdrop-blur-sm sm:top-4 sm:left-4 sm:text-[10px]">
            Peta jaringan pengadaan · simulasi
          </span>

          {SHOP_LABELS.map((shop) => (
            <span
              key={shop.name}
              className={`absolute ${shop.pos}`}
            >
              <span className="ai-node-label inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#081a12]/85 px-2 py-1 text-[10px] leading-none font-bold whitespace-nowrap text-white shadow-[0_8px_20px_-12px_rgba(0,0,0,0.8)] backdrop-blur-sm sm:text-xs">
                <span className={`size-1.5 rounded-[1px] ${shop.dot}`} />
                {shop.name}
                <span className="font-semibold text-emerald-200/80">{shop.qty}</span>
              </span>
            </span>
          ))}

          <span className="absolute top-[63%] left-1/2 -translate-x-1/2 sm:top-[67%]">
            <span className="ai-node-label flex flex-col items-center gap-0.5 rounded-xl border border-emerald-300/20 bg-[#081a12]/85 px-2.5 py-1.5 text-center shadow-[0_10px_26px_-14px_rgba(0,0,0,0.9)] backdrop-blur-sm">
              <span className="flex items-center gap-1.5 text-[10px] leading-none font-extrabold text-white sm:text-xs">
                <span className="size-1.5 rounded-[1px] bg-pixel-3" />
                Himpun Hub
              </span>
              <span className="text-[9px] leading-none font-semibold text-emerald-200/85 sm:text-[10px]">
                AI Agent · target 500 pcs
              </span>
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}
