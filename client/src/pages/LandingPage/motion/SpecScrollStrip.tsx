import { useEffect, useRef } from 'react'
import { useReducedMotion } from './useReducedMotion'

const SPEC_ITEMS = [
  'Gelas PET 16 oz',
  'Flat Lid 92mm',
  'Dome Lid 98mm',
  'Kraft Paper Bag M',
  'Cup Sleeve',
  'Tray 2 Cup',
  'Cup Holder',
  'Straw Kertas',
]

export function SpecScrollStrip() {
  const trackRef = useRef<HTMLDivElement>(null)
  const groupRef = useRef<HTMLUListElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const track = trackRef.current
    const group = groupRef.current
    if (!track || !group) return

    if (reduced) {
      track.style.transform = 'none'
      return
    }

    let groupWidth = group.getBoundingClientRect().width
    let frame = 0
    let visible = true

    const draw = () => {
      frame = 0
      if (groupWidth <= 0) return
      const scrolled = window.scrollY || document.documentElement.scrollTop || 0
      const offset = (((scrolled * 0.42) % groupWidth) + groupWidth) % groupWidth
      track.style.transform = `translate3d(${-offset}px, 0, 0)`
    }

    const cancel = () => {
      if (frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
    }

    const schedule = () => {
      if (!visible || document.hidden || frame) return
      frame = requestAnimationFrame(draw)
    }

    const handleVisibility = () => {
      if (document.hidden) cancel()
      else schedule()
    }

    let observer: IntersectionObserver | undefined
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting)
          if (visible) schedule()
          else cancel()
        },
        { rootMargin: '80px 0px' },
      )
      observer.observe(track)
    }

    const resizeObserver = new ResizeObserver(() => {
      groupWidth = group.getBoundingClientRect().width
      schedule()
    })
    resizeObserver.observe(group)

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    document.addEventListener('visibilitychange', handleVisibility)
    draw()

    return () => {
      cancel()
      observer?.disconnect()
      resizeObserver.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [reduced])

  return (
    <div className="overflow-hidden border-y border-line bg-surface py-4">
      <div ref={trackRef} className="flex w-max items-center will-change-transform">
        {[0, 1, 2].map((copy) => (
          <ul
            key={copy}
            ref={copy === 0 ? groupRef : undefined}
            className="flex shrink-0 items-center"
            aria-hidden={copy > 0 ? true : undefined}
          >
            {SPEC_ITEMS.map((item) => (
              <li key={item} className="flex items-center gap-3 px-5 sm:px-7">
                <span
                  className="size-1.5 shrink-0 rounded-[1px] bg-brand-accent"
                  aria-hidden="true"
                />
                <span className="font-serif text-xl leading-none whitespace-nowrap text-ink sm:text-2xl">
                  {item}
                </span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}
