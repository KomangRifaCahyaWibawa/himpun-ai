import { useRef, type CSSProperties } from 'react'
import { useScrollProgress } from './useScrollProgress'

const COLUMNS = 18
const ROWS = 4

const TILE_COLORS = [
  'bg-surface',
  'bg-cloud',
  'bg-brand-light',
  'bg-pixel-2',
  'bg-pixel-3',
  'bg-pixel-4',
  'bg-brand-accent',
  'bg-brand',
]

const tiles = Array.from({ length: COLUMNS * ROWS }, (_, index) => {
  const col = index % COLUMNS
  const row = Math.floor(index / COLUMNS)
  const arch = Math.sin((col / (COLUMNS - 1)) * Math.PI)
  const rowWeight = row === 1 || row === 2 ? 0.24 : 0.03
  const dither = (col * 3 + row * 5) % 4 === 0 ? -0.14 : 0.05
  const level = Math.max(0, Math.min(7, Math.round((arch * 0.82 + rowWeight + dither) * 7)))
  // Gelombang diagonal dari kiri-atas ke kanan-bawah + jitter baris terkontrol.
  const wave = (col * 0.62 + row * 2.4) / (COLUMNS * 0.62 + (ROWS - 1) * 2.4)
  const jitter = (((col * 7 + row * 11) % 5) - 2) * 0.022
  const delay = Math.min(0.74, Math.max(0, wave * 0.68 + jitter + 0.03))
  return {
    col,
    row,
    colorClass: TILE_COLORS[level],
    delay,
    mobileHidden: col < 3 || col > 14,
  }
})

export function PixelDivider({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrollProgress(ref, { start: 0.96, end: 0.58 })

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`relative overflow-hidden border-y border-line bg-canvas py-8 sm:py-10 ${className}`.trim()}
    >
      <div className="mx-auto grid max-w-2xl grid-cols-[repeat(12,minmax(0,1fr))] gap-1 px-4 sm:grid-cols-[repeat(18,minmax(0,1fr))] sm:gap-1.5 sm:px-6">
        {tiles.map((tile) => (
          <span
            key={`${tile.col}-${tile.row}`}
            className={`pixel-divider-tile aspect-square rounded-[2px] ${tile.colorClass} ${
              tile.mobileHidden ? 'max-sm:hidden' : ''
            }`}
            style={{ '--d': tile.delay.toFixed(3) } as CSSProperties}
          />
        ))}
      </div>
    </div>
  )
}
