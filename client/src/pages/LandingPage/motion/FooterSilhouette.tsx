import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { gsap } from './gsap'

const SILHOUETTE_BLOCKS: Array<[number, number, number, number]> = [
  // Bingkai paket piksel
  [40, 40, 520, 36],
  [40, 40, 36, 420],
  [524, 40, 36, 420],
  [40, 424, 520, 36],
  // Pita atas paket
  [242, 40, 116, 58],
  [278, 40, 44, 96],
  // Monogram H besar
  [148, 166, 60, 190],
  [452, 166, 60, 190],
  [208, 232, 84, 56],
  [328, 232, 124, 56],
  [292, 232, 36, 56],
  // Aksen piksel lepas
  [596, 112, 44, 44],
  [638, 158, 24, 24],
  [80, 486, 56, 28],
  [600, 360, 30, 30],
  [640, 396, 44, 44],
]

const TWINKLE_BLOCKS: Array<{ x: number; y: number; delay: string }> = [
  { x: 596, y: 112, delay: '0s' },
  { x: 640, y: 396, delay: '0.9s' },
  { x: 80, y: 486, delay: '1.7s' },
  { x: 278, y: 40, delay: '2.4s' },
  { x: 600, y: 360, delay: '3.1s' },
]

function SilhouetteSvg() {
  return (
    <svg viewBox="0 0 700 560" className="block h-auto w-full" aria-hidden="true">
      <g fill="currentColor">
        {SILHOUETTE_BLOCKS.map(([x, y, width, height], index) => (
          <rect
            key={`${x}-${y}-${width}-${height}`}
            x={x}
            y={y}
            width={width}
            height={height}
            rx="6"
            opacity={index % 3 === 0 ? 0.9 : 0.62}
          />
        ))}
      </g>
      <g fill="currentColor">
        {TWINKLE_BLOCKS.map((block) => (
          <rect
            key={`${block.x}-${block.y}`}
            className="footer-pixel-twinkle"
            x={block.x}
            y={block.y}
            width="22"
            height="22"
            rx="3"
            style={{ '--tw-delay': block.delay } as CSSProperties}
          />
        ))}
      </g>
    </svg>
  )
}

interface FooterSilhouetteProps {
  reduced: boolean
}

/**
 * Siluet piksel raksasa di latar footer: parallax scroll-scrubbed,
 * kilau mengikuti pointer untuk desktop, dan versi statis untuk
 * reduced motion / perangkat sentuh.
 */
export function FooterSilhouette({ reduced }: FooterSilhouetteProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const plateRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const root = rootRef.current
    const plate = plateRef.current
    // Ref footer induk belum terpasang saat efek anak berjalan; cari dari DOM sendiri.
    const footer = root?.closest<HTMLElement>('footer')
    if (!footer || !root || !plate || reduced) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        plate,
        { y: 72, scale: 1.04 },
        {
          y: -20,
          scale: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: footer,
            start: 'top 96%',
            end: 'bottom bottom',
            scrub: 0.6,
          },
        },
      )
    }, footer)

    // Parallax tetap aktif di perangkat tanpa hover; kilau hanya untuk pointer fine.
    const finePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine)',
    ).matches
    let frame = 0
    let nextX = 0
    let nextY = 0

    const apply = () => {
      frame = 0
      root.style.setProperty('--shimmer-x', `${nextX.toFixed(1)}px`)
      root.style.setProperty('--shimmer-y', `${nextY.toFixed(1)}px`)
    }
    const handleMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const rect = footer.getBoundingClientRect()
      nextX = event.clientX - rect.left
      nextY = event.clientY - rect.top
      root.style.setProperty('--shimmer-on', '1')
      if (!frame) frame = requestAnimationFrame(apply)
    }
    const handleLeave = () => {
      root.style.setProperty('--shimmer-on', '0')
    }

    if (finePointer) {
      footer.addEventListener('pointermove', handleMove, { passive: true })
      footer.addEventListener('pointerleave', handleLeave)
    }
    return () => {
      if (frame) cancelAnimationFrame(frame)
      if (finePointer) {
        footer.removeEventListener('pointermove', handleMove)
        footer.removeEventListener('pointerleave', handleLeave)
      }
      ctx.revert()
    }
  }, [reduced])

  return (
    <div ref={rootRef} aria-hidden="true" className="footer-silhouette">
      <div ref={plateRef} className="footer-silhouette-plate">
        <div className="footer-silhouette-base">
          <SilhouetteSvg />
        </div>
      </div>
      <span className="footer-shimmer-glow" />
    </div>
  )
}
