import { HERO_EMBLEM_COLORS, HERO_EMBLEM_ROWS } from './heroEmblem'
import type { WfShopVariant } from './heroWorkflowState'

export function WfEmblem({
  x,
  y,
  size,
  tile = 'var(--color-forest)',
}: {
  x: number
  y: number
  size: number
  tile?: string
}) {
  const pad = size * 0.13
  const gap = size * 0.028
  const cell = (size - pad * 2 - gap * 4) / 5
  return (
    <g>
      <rect x={x} y={y} width={size} height={size} rx={size * 0.18} fill={tile} />
      {HERO_EMBLEM_ROWS.flatMap((row, rowIndex) =>
        Array.from(row).map((char, colIndex) => {
          const color = HERO_EMBLEM_COLORS[char]
          if (!color) return null
          return (
            <rect
              key={`${rowIndex}-${colIndex}`}
              x={x + pad + colIndex * (cell + gap)}
              y={y + pad + rowIndex * (cell + gap)}
              width={cell}
              height={cell}
              fill={`var(${color.token})`}
            />
          )
        }),
      )}
    </g>
  )
}

/** Local 104x80 stall, drawn at translate(cx - 52, 130). */
export function WfShop({ variant }: { variant: WfShopVariant }) {
  const [awningA, awningB] = variant.awning
  return (
    <g className="wf-shop-art">
      <ellipse cx="52" cy="77" rx="42" ry="5" fill="var(--color-forest)" opacity="0.1" />

      <g>
        <rect
          x="38"
          y="38"
          width="28"
          height="24"
          rx="10"
          fill={variant.apron}
        />
        <circle cx="52" cy="30.5" r="9.5" fill="var(--wf-skin)" />
        {variant.bun && <circle cx="52" cy="19.5" r="5" fill={variant.hair} />}
        {variant.beret && (
          <path
            d="M41 27 Q42 16 53 16 Q64 17 63 27 Z"
            fill={variant.hair}
          />
        )}
        {variant.longHair && (
          <path
            d="M42 33 Q40 19 52 19 Q65 19 63 34 L59 34 Q60 25 52 24 Q45 25 46 34 Z"
            fill={variant.hair}
          />
        )}
        {!variant.beret && !variant.longHair && (
          <path
            d="M43 28 Q43 20 52 20 Q61 20 61 28 Q57 24 52 24 Q47 24 43 28 Z"
            fill={variant.hair}
          />
        )}
        <circle cx="48.6" cy="31" r="1.15" fill="var(--color-ink)" />
        <circle cx="55.4" cy="31" r="1.15" fill="var(--color-ink)" />
        <path
          d="M48.8 35 Q52 37.8 55.2 35"
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="45.4" cy="34" r="1.6" fill="var(--color-warning)" opacity="0.35" />
        <circle cx="58.6" cy="34" r="1.6" fill="var(--color-warning)" opacity="0.35" />

        <g transform="translate(62 43)">
          <g className="wf-wave">
            <path
              d="M0 0 Q8 -3 13 -13"
              fill="none"
              stroke={variant.apron}
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <circle cx="14.5" cy="-16" r="4.2" fill="var(--wf-skin)" />
          </g>
        </g>
      </g>

      <rect
        x="12"
        y="42"
        width="80"
        height="34"
        rx="6"
        fill="var(--color-surface)"
        stroke="var(--color-line)"
        strokeWidth="1.5"
      />
      <rect x="12" y="42" width="80" height="9" rx="4.5" fill="var(--color-cloud)" />
      <path
        d="M24 57 H80 M24 64 H80 M24 70 H80"
        stroke="var(--color-line)"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.75"
      />
      <rect x="17" y="31" width="13" height="11" rx="2.5" fill={variant.crate} />
      <path
        d="M23.5 31 V42 M17 36.5 H30"
        stroke="var(--color-surface)"
        strokeWidth="1.4"
        opacity="0.65"
      />
      <rect
        x="78"
        y="31"
        width="10"
        height="11"
        rx="2"
        fill="var(--color-brand-light)"
        stroke="var(--color-line)"
        strokeWidth="1"
      />
      <path
        d="M81 31 L83 25 L85 31"
        fill="none"
        stroke={variant.apron}
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      <rect x="8" y="1" width="88" height="14" rx="5" fill={awningA} />
      <path
        d="M20 1 V15 M32 1 V15 M44 1 V15 M56 1 V15 M68 1 V15 M80 1 V15"
        stroke={awningB}
        strokeWidth="7"
        opacity="0.92"
      />
      <rect
        x="8"
        y="1"
        width="88"
        height="14"
        rx="5"
        fill="none"
        stroke="var(--color-forest)"
        strokeOpacity="0.08"
      />
      {[15, 27.5, 40, 52.5, 65, 77.5, 90].map((cx, index) => (
        <circle
          key={cx}
          cx={cx}
          cy="15"
          r="4.6"
          fill={index % 2 === 0 ? awningA : awningB}
        />
      ))}
    </g>
  )
}

/** Local 175x68 delivery truck, drawn at translate(205, 430). */
export function WfTruck() {
  return (
    <g className="wf-truck">
      <ellipse cx="90" cy="67" rx="86" ry="6" fill="var(--color-forest)" opacity="0.1" />

      <rect x="22" y="-16" width="28" height="24" rx="4" fill="var(--color-warning)" />
      <rect x="33" y="-16" width="5" height="24" fill="var(--color-surface)" opacity="0.5" />
      <rect x="25" y="-11" width="6" height="6" rx="1" fill="var(--color-surface)" opacity="0.8" />
      <rect x="54" y="-20" width="30" height="28" rx="4" fill="var(--color-pixel-2)" />
      <rect x="66" y="-20" width="5" height="28" fill="var(--color-surface)" opacity="0.55" />
      <rect x="58" y="-14" width="7" height="7" rx="1" fill="var(--color-brand)" />
      <rect x="86" y="-12" width="25" height="20" rx="4" fill="var(--color-cloud)" stroke="var(--color-line)" />
      <rect x="96" y="-12" width="4" height="20" fill="var(--color-surface)" opacity="0.8" />
      <rect x="90" y="-8" width="6" height="6" rx="1" fill="var(--color-brand-accent)" />

      <rect x="8" y="4" width="104" height="48" rx="10" fill="var(--color-brand)" />
      <rect
        x="13"
        y="9"
        width="94"
        height="38"
        rx="7"
        fill="none"
        stroke="var(--color-pixel-4)"
        strokeOpacity="0.4"
        strokeWidth="1.4"
      />
      <WfEmblem x={43} y={13} size={30} />

      <path
        d="M112 52 V22 Q112 14 120 14 H140 L156 30 L160 34 Q162 36 162 40 V52 Z"
        fill="var(--color-brand-accent)"
      />
      <path d="M121 21 H137 L149 33 H121 Z" fill="var(--color-cloud)" />
      <path d="M133 21 V33" stroke="var(--color-brand-accent)" strokeWidth="2" />
      <circle cx="158" cy="41" r="2.8" fill="var(--color-warning)" />
      <rect x="150" y="50" width="16" height="5" rx="2.5" fill="var(--color-brand-dark)" />

      <circle cx="34" cy="58" r="11" fill="var(--color-ink)" stroke="var(--color-surface)" strokeWidth="4" />
      <g className="wf-wheel">
        <path
          d="M34 49 V67 M25 58 H43"
          stroke="var(--color-line)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="34" cy="58" r="3" fill="var(--color-line)" />
      </g>
      <circle cx="138" cy="58" r="11" fill="var(--color-ink)" stroke="var(--color-surface)" strokeWidth="4" />
      <g className="wf-wheel">
        <path
          d="M138 49 V67 M129 58 H147"
          stroke="var(--color-line)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="138" cy="58" r="3" fill="var(--color-line)" />
      </g>
    </g>
  )
}

/** Local 70x72 smiling courier, drawn at translate(492, 428). */
export function WfCourier() {
  return (
    <g>
      <ellipse cx="28" cy="70" rx="27" ry="4" fill="var(--color-forest)" opacity="0.1" />
      <rect x="21" y="50" width="6.5" height="16" rx="2.5" fill="var(--color-brand-dark)" />
      <rect x="31" y="50" width="6.5" height="16" rx="2.5" fill="var(--color-brand-dark)" />
      <rect x="17.5" y="63" width="12" height="5.5" rx="2.5" fill="var(--color-forest)" />
      <rect x="29.5" y="63" width="12" height="5.5" rx="2.5" fill="var(--color-forest)" />

      <rect x="14" y="28" width="30" height="26" rx="11" fill="var(--color-brand-accent)" />
      <path
        d="M15 44 Q30 49 43 42"
        fill="none"
        stroke="var(--color-brand-dark)"
        strokeOpacity="0.35"
        strokeWidth="2"
      />
      <rect x="22" y="35" width="10" height="10" rx="2.5" fill="var(--color-surface)" />
      <rect x="24.5" y="37.5" width="2.4" height="5" fill="var(--color-brand)" />
      <rect x="27.8" y="37.5" width="2.4" height="5" fill="var(--color-brand-accent)" />

      <g className="wf-courier-arm">
        <path
          d="M17 35 Q9 40 7 49"
          fill="none"
          stroke="var(--color-brand-accent)"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <rect x="0" y="43" width="15" height="16" rx="3" fill="var(--color-warning)" />
        <rect x="6" y="43" width="3" height="16" fill="var(--color-surface)" opacity="0.55" />
        <circle cx="7" cy="52" r="3.6" fill="var(--wf-skin)" />
      </g>

      <circle cx="29" cy="18" r="12" fill="var(--wf-skin)" />
      <path d="M17 15 Q18 4 30 4 Q42 5 41 15 Z" fill="var(--color-brand)" />
      <path d="M28 11 H47 Q49 11 49 13 Q49 15 47 15 H33 Z" fill="var(--color-brand-dark)" />
      <circle cx="24.5" cy="20" r="1.25" fill="var(--color-ink)" />
      <circle cx="33" cy="20" r="1.25" fill="var(--color-ink)" />
      <path
        d="M24 24 Q29 28 34 24"
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="21.5" cy="23" r="1.6" fill="var(--color-warning)" opacity="0.35" />
      <circle cx="36.5" cy="23" r="1.6" fill="var(--color-warning)" opacity="0.35" />

      <g className="wf-courier-wave">
        <path
          d="M42 34 Q50 31 54 20"
          fill="none"
          stroke="var(--color-brand-accent)"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <circle cx="55" cy="17" r="4.2" fill="var(--wf-skin)" />
      </g>
    </g>
  )
}
