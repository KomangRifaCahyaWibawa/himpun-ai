import { useLayoutEffect, useRef } from 'react'
import { gsap, ScrollTrigger } from './gsap'

const CORNER_PATTERN = [
  '1110',
  '1120',
  '1200',
  '1000',
]

const BLOCK_TONE: Record<string, string> = {
  '1': 'bg-brand-accent/70',
  '2': 'bg-pixel-4/65',
}

function PixelCorner({ className }: { className: string }) {
  return (
    <span className={`grid grid-cols-4 gap-[3px] ${className}`}>
      {CORNER_PATTERN.flatMap((row, rowIndex) =>
        row.split('').map((cell, colIndex) => (
          <span
            key={`${rowIndex}-${colIndex}`}
            className={`size-1.5 rounded-[1px] sm:size-2 ${
              cell === '0' ? 'bg-brand/10' : BLOCK_TONE[cell]
            }`}
          />
        )),
      )}
    </span>
  )
}

interface HeroFrameProps {
  reduced: boolean
}

/**
 * Bingkai blok piksel emerald di tepi hero yang menyusut ke logo H
 * di headline seiring scroll (scroll-scrubbed).
 */
export function HeroFrame({ reduced }: HeroFrameProps) {
  const frameRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const frame = frameRef.current
    // Ref section induk belum terpasang saat efek anak berjalan; cari dari DOM sendiri.
    const hero = frame?.closest<HTMLElement>('section')
    if (!frame || !hero) return
    if (reduced) {
      frame.style.transform = 'none'
      frame.style.opacity = '1'
      return
    }

    let active = true
    const ctx = gsap.context(() => {
      const delta = () => {
        const heroRect = hero.getBoundingClientRect()
        const slot = hero.querySelector<HTMLElement>('[data-hero-emblem-slot]')
        if (!slot) return { x: 0, y: 0 }
        const slotRect = slot.getBoundingClientRect()
        return {
          x:
            slotRect.left +
            slotRect.width / 2 -
            (heroRect.left + heroRect.width / 2),
          y:
            slotRect.top +
            slotRect.height / 2 -
            (heroRect.top + heroRect.height / 2),
        }
      }

      gsap.fromTo(
        frame,
        { x: 0, y: 0, scale: 1, opacity: 1 },
        {
          x: () => delta().x,
          y: () => delta().y,
          scale: 0.08,
          opacity: 0,
          ease: 'power1.in',
          scrollTrigger: {
            trigger: hero,
            start: 'top top',
            end: '72% top',
            scrub: 0.5,
            invalidateOnRefresh: true,
          },
        },
      )
    }, frame)

    const refresh = () => ScrollTrigger.refresh()
    document.fonts?.ready.then(() => {
      if (active) refresh()
    }).catch(() => {})

    return () => {
      active = false
      ctx.revert()
    }
  }, [reduced])

  return (
    <div
      ref={frameRef}
      aria-hidden="true"
      className="hero-frame pointer-events-none absolute inset-2.5 z-0 sm:inset-4 lg:inset-5"
    >
      <PixelCorner className="absolute top-0 left-0" />
      <PixelCorner className="absolute top-0 right-0 -scale-x-100" />
      <PixelCorner className="absolute bottom-0 left-0 -scale-y-100" />
      <PixelCorner className="absolute right-0 bottom-0 -scale-100" />
      <span className="absolute top-0 left-1/2 hidden -translate-x-1/2 gap-[3px] sm:flex">
        <span className="size-1.5 rounded-[1px] bg-brand-accent/50" />
        <span className="size-1.5 rounded-[1px] bg-pixel-4/45" />
        <span className="size-1.5 rounded-[1px] bg-brand/15" />
        <span className="size-1.5 rounded-[1px] bg-pixel-4/45" />
        <span className="size-1.5 rounded-[1px] bg-brand-accent/50" />
      </span>
      <span className="absolute bottom-0 left-1/2 hidden -translate-x-1/2 gap-[3px] sm:flex">
        <span className="size-1.5 rounded-[1px] bg-brand/15" />
        <span className="size-1.5 rounded-[1px] bg-brand-accent/50" />
        <span className="size-1.5 rounded-[1px] bg-brand/15" />
      </span>
    </div>
  )
}
