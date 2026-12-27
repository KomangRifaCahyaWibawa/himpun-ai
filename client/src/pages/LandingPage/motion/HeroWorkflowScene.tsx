import type { CSSProperties } from 'react'
import {
  WF_PHASE_SHORT,
  WF_SHOP_VARIANTS,
  WF_SHOPS,
  WF_TOOLTIP,
  type WfSpot,
  type WfState,
} from './heroWorkflowState'
import { WfCourier, WfEmblem, WfShop, WfTruck } from './HeroWorkflowArt'

interface SceneProps {
  state: WfState
  activeSpot: WfSpot | null
  onEnter: (spot: WfSpot) => void
  onLeave: (spot: WfSpot) => void
  onFocus: (spot: WfSpot) => void
  onBlur: (spot: WfSpot) => void
}

type RiderKind = 'box' | 'cup'

function Rider({
  d,
  delay,
  duration,
  kind,
  tone,
}: {
  d: string
  delay: string
  duration: string
  kind: RiderKind
  tone: string
}) {
  return (
    <g
      className="wf-rider"
      style={
        {
          offsetPath: `path("${d}")`,
          '--wf-delay': delay,
          '--wf-duration': duration,
        } as CSSProperties
      }
    >
      <g transform="translate(-12 -12)">
        {kind === 'box' ? (
          <>
            <rect
              x="1"
              y="3"
              width="22"
              height="20"
              rx="4"
              fill={tone}
              stroke="var(--color-surface)"
              strokeWidth="2"
            />
            <path
              d="M12 3 V23 M1 13 H23"
              stroke="var(--color-surface)"
              strokeWidth="2"
              opacity="0.6"
            />
            <rect x="4.5" y="6.5" width="6" height="6" rx="1" fill="var(--color-surface)" opacity="0.85" />
          </>
        ) : (
          <>
            <path
              d="M5 5 H19 L17.2 22 Q16.8 24 14.8 24 H9.2 Q7.2 24 6.8 22 Z"
              fill="var(--color-pixel-3)"
              stroke="var(--color-brand-accent)"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <rect x="3.5" y="2" width="17" height="4.2" rx="2" fill="var(--color-brand-accent)" />
            <path
              d="M14 3 L18 -3"
              stroke="var(--color-brand)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </>
        )}
      </g>
    </g>
  )
}

function Spark({
  color,
  size,
  glow = false,
}: {
  color: string
  size: number
  glow?: boolean
}) {
  return (
    <path
      className={glow ? 'wf-spark' : undefined}
      d={`M0 ${-size} Q${size * 0.18} ${-size * 0.18} ${size} 0 Q${size * 0.18} ${size * 0.18} 0 ${size} Q${-size * 0.18} ${size * 0.18} ${-size} 0 Q${-size * 0.18} ${-size * 0.18} 0 ${-size} Z`}
      fill={color}
    />
  )
}

function Coin() {
  return (
    <>
      <circle r="8.5" fill="var(--color-warning)" stroke="var(--color-surface)" strokeWidth="2" />
      <circle r="5.6" fill="none" stroke="var(--color-surface)" strokeWidth="1.2" opacity="0.7" />
      <path
        d="M0 -4 L3.4 0 L0 4 L-3.4 0 Z"
        fill="none"
        stroke="var(--color-surface)"
        strokeWidth="1.6"
      />
    </>
  )
}

export function HeroWorkflowScene({
  state,
  activeSpot,
  onEnter,
  onLeave,
  onFocus,
  onBlur,
}: SceneProps) {
  const bind = (spot: WfSpot) => ({
    className: 'wf-spot',
    'data-active': activeSpot === spot,
    role: 'group',
    tabIndex: 0,
    'aria-label': WF_TOOLTIP[spot].detail + ' ' + WF_TOOLTIP[spot].title,
    onPointerEnter: () => onEnter(spot),
    onPointerLeave: () => onLeave(spot),
    onFocus: () => onFocus(spot),
    onBlur: () => onBlur(spot),
  })
  const truckBind = bind('truck')
  const riderDelays = [
    ['0.05s', '0.45s'],
    ['0.15s', '0.6s'],
    ['0.3s', '0.75s'],
  ]

  return (
    <svg
      viewBox="0 0 720 600"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 size-full"
      role="group"
      aria-label="Ilustrasi alur pengadaan kolektif Himpun"
    >
      <g aria-hidden="true">
        <rect x="64" y="40" width="26" height="26" rx="7" fill="var(--color-brand)" />
        <path
          d="M77 46 Q78 52 84 53 Q78 54 77 60 Q76 54 70 53 Q76 52 77 46 Z"
          fill="var(--color-surface)"
        />
        <text x="100" y="59.5" fontSize="19.5" fontWeight="800" fill="var(--color-brand-dark)">
          Pengadaan Kolektif Otomatis
        </text>
        <text x="656" y="57" textAnchor="end" fontSize="14.5" fontWeight="700" fill="var(--color-brand-accent)">
          {`Fase ${state.phase + 1}/4 · ${WF_PHASE_SHORT[state.phase]}`}
        </text>
        {[0, 1, 2, 3].map((index) => (
          <rect
            key={index}
            x={560 + index * 24}
            y="67"
            width="20"
            height="4"
            rx="2"
            fill={
              index === state.phase
                ? 'var(--color-brand-accent)'
                : index < state.phase
                  ? 'var(--color-brand)'
                  : 'var(--color-pixel-2)'
            }
          />
        ))}
      </g>

      <g aria-hidden="true">
        <rect x="64" y="530" width="592" height="34" rx="17" fill="var(--color-surface)" fillOpacity="0.82" stroke="var(--color-line)" />
        <circle cx="211" cy="547" r="2.6" fill="var(--color-warning)" />
        <circle cx="516" cy="547" r="2.6" fill="var(--color-brand-accent)" />
        <text x="134" y="552.5" textAnchor="middle" fontSize="16.5" fontWeight="700" fill="var(--color-brand-dark)">
          Total 500 pcs
        </text>
        <text x="366" y="552.5" textAnchor="middle" fontSize="16.5" fontWeight="700" fill="var(--color-brand-dark)">
          Harga Grosir Terkunci Rp 800/pcs
        </text>
        <text x="588" y="552.5" textAnchor="middle" fontSize="16.5" fontWeight="700" fill="var(--color-brand-dark)">
          Bagi Biaya Adil
        </text>
      </g>

      <g aria-hidden="true">
        <rect x="66" y="76" width="8" height="8" fill="var(--color-pixel-2)" />
        <rect x="76" y="84" width="4" height="4" fill="var(--color-pixel-3)" />
        <rect x="646" y="76" width="8" height="8" fill="var(--color-pixel-2)" />
        <rect x="636" y="84" width="4" height="4" fill="var(--color-pixel-3)" />
        <rect x="66" y="372" width="6" height="6" fill="var(--color-pixel-3)" opacity="0.65" />
        <rect x="636" y="358" width="7" height="7" fill="var(--color-pixel-2)" opacity="0.8" />
        <circle cx="70" cy="448" r="3" fill="var(--color-brand-accent)" opacity="0.35" />
        <circle cx="648" cy="452" r="2.5" fill="var(--color-brand)" opacity="0.3" />
      </g>

      {WF_SHOPS.map((shop) => (
        <g key={`path-${shop.id}`} aria-hidden="true">
          <path d={shop.path} className="wf-flow-halo" />
          <path d={shop.path} className="wf-flow-path" />
        </g>
      ))}

      <g aria-hidden="true">
        {WF_SHOPS.map((shop, shopIndex) =>
          (['box', 'cup'] as const).map((kind, kindIndex) => (
            <Rider
              key={`${shop.id}-${kind}`}
              d={shop.path}
              kind={kind}
              tone={
                kind === 'box'
                  ? shopIndex === 0
                    ? 'var(--color-warning)'
                    : 'var(--color-pixel-2)'
                  : 'var(--color-pixel-3)'
              }
              delay={riderDelays[shopIndex][kindIndex]}
              duration={`${(shop.rideMs + kindIndex * 120) / 1000}s`}
            />
          )),
        )}
      </g>

      {/* Himpun Hub / AI Agent */}
      <rect className="wf-hub-halo" x="140" y="258" width="440" height="152" rx="26" />
      <g aria-hidden="true">
        <rect className="wf-hub-halo wf-hub-halo--late" x="140" y="258" width="440" height="152" rx="26" />
        <rect x="140" y="265" width="440" height="152" rx="24" fill="var(--color-forest)" opacity="0.07" />
        <rect
          x="140"
          y="258"
          width="440"
          height="152"
          rx="24"
          fill="var(--color-surface)"
          stroke="var(--color-line)"
          strokeWidth="1.5"
        />

        <circle className="wf-ai-glow" cx="181" cy="295" r="31" fill="var(--color-brand-light)" />
        <circle
          className="wf-ai-orbit"
          cx="181"
          cy="295"
          r="26"
          fill="none"
          stroke="var(--color-brand-accent)"
          strokeWidth="2"
          strokeDasharray="3 6"
          strokeLinecap="round"
        />
        <g className="wf-ai-core">
          <WfEmblem x={162} y={276} size={38} />
        </g>

        <text x="212" y="291" fontSize="20" fontWeight="800" fill="var(--color-ink)">
          Himpun Hub
        </text>
        <text x="212" y="310" fontSize="14.5" fontWeight="700" fill="var(--color-brand-accent)">
          AI Agent
        </text>

        {[0, 1, 2].map((index) => (
          <g key={index} transform={`translate(${343 + index * 15} 294)`}>
            <g className="wf-check" data-on={index < state.approvals}>
              <circle r="7.5" fill="var(--color-brand-accent)" />
              <path
                d="M-3.4 0.2 L-0.9 2.7 L3.8 -2.7"
                fill="none"
                stroke="var(--color-surface)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          </g>
        ))}
        <text
          key={state.approvalsDone ? 'approved' : 'waiting'}
          x="388"
          y="299"
          fontSize="14.5"
          fontWeight="800"
          fill={state.approvalsDone ? 'var(--color-brand-dark)' : 'var(--color-muted)'}
        >
          {state.approvalsDone ? '3/3 UMKM Setuju!' : `${state.approvals}/3 UMKM setuju`}
        </text>

        <text
          key={state.count}
          className="wf-count-value"
          x="158"
          y="365"
          fontSize="42"
          fontWeight="800"
          letterSpacing="-1"
          fill="var(--color-ink)"
        >
          {state.count}
          <tspan dx="5" fontSize="18" fontWeight="700" fill="var(--color-muted)">
            pcs
          </tspan>
        </text>

        <text className="wf-target-wait" x="286" y="347.5" fontSize="12.5" fontWeight="600" fill="var(--color-muted)">
          Menuju target grosir
        </text>
        <g className="wf-target">
          <rect x="284" y="330" width="196" height="28" rx="14" fill="var(--color-brand-light)" />
          <text
            x="382"
            y="348.5"
            textAnchor="middle"
            fontSize="13.5"
            fontWeight="800"
            fill="var(--color-brand-dark)"
          >
            Target Grosir Tercapai
          </text>
        </g>

        <rect className="wf-price-aura" x="295" y="365" width="158" height="35" rx="11" fill="var(--color-pixel-3)" />
        <text className="wf-old-price" x="158" y="392" fontSize="17.5" fontWeight="700" fill="var(--color-muted)">
          Rp 1.000/pcs
        </text>
        <rect className="wf-old-line" x="156" y="383.5" width="119" height="2.2" rx="1.1" fill="var(--color-muted)" />
        <path
          className="wf-arrow"
          d="M280 386 H292 M287 381 L292 386 L287 391"
          fill="none"
          stroke="var(--color-brand-accent)"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text className="wf-new-price" x="302" y="393" fontSize="24" fontWeight="800" fill="var(--color-brand-dark)">
          Rp 800/pcs
        </text>
        <g className="wf-savings">
          <rect x="452" y="367" width="98" height="27" rx="13.5" fill="var(--color-warning)" />
          <text x="501" y="385" textAnchor="middle" fontSize="13.5" fontWeight="800" fill="var(--color-surface)">
            Hemat 16%!
          </text>
        </g>
      </g>

      <g aria-hidden="true">
        <g transform="translate(446 360)">
          <Spark glow color="var(--color-warning)" size={7} />
        </g>
        <g transform="translate(556 396)">
          <Spark glow color="var(--color-pixel-4)" size={6} />
        </g>
        <g transform="translate(304 366)">
          <Spark glow color="var(--color-brand-accent)" size={5} />
        </g>
      </g>

      {/* Road */}
      <path
        className="wf-road"
        d="M100 502 H626"
        fill="none"
        stroke="var(--color-line)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="3 13"
      />

      {/* Tiga kedai UMKM */}
      {WF_SHOPS.map((shop, index) => (
        <g key={shop.id} transform={`translate(${shop.cx} 0)`}>
          <g {...bind(shop.id)}>
            <rect className="wf-focus-ring" x="-68" y="126" width="136" height="122" rx="18" />
            <g transform="translate(-52 130)">
              <WfShop variant={WF_SHOP_VARIANTS[index]} />
            </g>
            <g transform="translate(0 214)" aria-hidden="true">
              <rect
                x="-62"
                y="0"
                width="124"
                height="27"
                rx="13.5"
                fill="var(--color-surface)"
                stroke="var(--color-line)"
                strokeWidth="1.4"
              />
              <circle cx="-49" cy="13.5" r="2.8" fill={shop.dot} />
              <text x="5" y="18.6" textAnchor="middle" fontSize="18.5" fontWeight="700" fill="var(--color-ink)">
                {shop.name}
              </text>
            </g>
          </g>

          <g transform="translate(0 92)" aria-hidden="true">
            <g className="wf-bubble" data-on={index < state.bubbles}>
              <path
                d="M-7 29 L0 37 L7 29 Z"
                fill="var(--color-surface)"
                stroke="var(--color-line)"
                strokeWidth="1.4"
              />
              <rect
                x="-77"
                y="0"
                width="154"
                height="30"
                rx="15"
                fill="var(--color-surface)"
                stroke="var(--color-line)"
                strokeWidth="1.4"
              />
              <text x="0" y="20.5" textAnchor="middle" fontSize="18.5" fontWeight="800" fill="var(--color-brand-dark)">
                {shop.bubble}
              </text>
            </g>
          </g>
        </g>
      ))}

      {/* Supplier truck + courier */}
      <g className="wf-truck-wrap">
        <g
          {...truckBind}
          tabIndex={state.shipping ? 0 : -1}
          aria-hidden={!state.shipping}
        >
          <rect
            className="wf-focus-ring"
            x="190"
            y="413"
            width="452"
            height="95"
            rx="22"
          />
          <rect x="194" y="419" width="440" height="84" fill="transparent" />
          <g className="wf-truck-float">
            <g transform="translate(205 435)">
              <WfTruck />
            </g>
          </g>
          <g className="wf-courier-bob">
            <g transform="translate(494 433)">
              <WfCourier />
            </g>
          </g>

          <g aria-hidden="true">
            <g transform="translate(588 440)">
              <g className="wf-float wf-float--1">
                <Coin />
              </g>
            </g>
            <g transform="translate(625 470)">
              <g className="wf-float wf-float--2">
                <Spark color="var(--color-warning)" size={8} />
              </g>
            </g>
            <g transform="translate(463 456)">
              <g className="wf-float wf-float--3">
                <Spark color="var(--color-brand-accent)" size={6} />
              </g>
            </g>
            <g transform="translate(568 414)">
              <g className="wf-float wf-float--4">
                <Coin />
              </g>
            </g>
            <g transform="translate(642 438)">
              <g className="wf-float wf-float--2">
                <Spark color="var(--color-pixel-4)" size={5} />
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  )
}
