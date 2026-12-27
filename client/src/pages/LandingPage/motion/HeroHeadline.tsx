import { useEffect, useRef, type CSSProperties } from 'react'
import { HERO_EMBLEM_COLORS, HERO_EMBLEM_ROWS } from './heroEmblem'
import type { HeroIntroStage } from './useHeroIntro'

function Word({ children, index }: { children: string; index: number }) {
  return (
    <span
      className="hero-word"
      style={{ '--hero-word-index': index } as CSSProperties}
    >
      {children}
    </span>
  )
}

interface HeroHeadlineProps {
  stage: HeroIntroStage
  reduced: boolean
}

export function HeroHeadline({ stage, reduced }: HeroHeadlineProps) {
  const slotRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (reduced || stage !== 'running') return
    const slot = slotRef.current
    if (!slot) return
    let active = true
    const update = () => {
      if (!active) return
      const rect = slot.getBoundingClientRect()
      const root = document.documentElement
      const dx = root.clientWidth / 2 - (rect.left + rect.width / 2)
      const dy = root.clientHeight / 2 - (rect.top + rect.height / 2)
      slot.style.setProperty('--hero-emblem-dx', `${dx}px`)
      slot.style.setProperty('--hero-emblem-dy', `${dy}px`)
    }
    update()
    window.addEventListener('resize', update)
    document.fonts?.ready.then(update).catch(() => {})
    return () => {
      active = false
      window.removeEventListener('resize', update)
    }
  }, [stage, reduced])

  return (
    <h1 className="mt-5 font-serif text-[2.4rem] leading-[1.04] tracking-[-0.01em] text-ink sm:text-5xl xl:text-[3.5rem]">
      <span className="block">
        <Word index={0}>Satukan</Word> <Word index={1}>kebutuhan</Word>{' '}
        <Word index={2}>usaha,</Word>
      </span>
      <span className="block text-brand italic">
        <Word index={3}>jangkau</Word>{' '}
        <span className="inline-flex items-baseline whitespace-nowrap">
          <span
            ref={slotRef}
            className="hero-emblem-slot"
            data-hero-emblem-slot
            aria-hidden="true"
          >
            <span className="hero-emblem">
              {HERO_EMBLEM_ROWS.flatMap((row, rowIndex) =>
                Array.from(row).map((char, colIndex) => {
                  const color = HERO_EMBLEM_COLORS[char]
                  return (
                    <span
                      key={`${rowIndex}-${colIndex}`}
                      style={
                        color
                          ? { backgroundColor: `var(${color.token})` }
                          : undefined
                      }
                    />
                  )
                }),
              )}
            </span>
          </span>
          <span className="sr-only">H</span>
          <Word index={4}>arga</Word>
        </span>{' '}
        <Word index={5}>grosir.</Word>
      </span>
    </h1>
  )
}
