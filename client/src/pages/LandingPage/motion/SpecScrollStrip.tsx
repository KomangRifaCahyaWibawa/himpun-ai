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

const DOT_COLORS = [
  'bg-brand-accent',
  'bg-teal-400',
  'bg-lime-400',
  'bg-amber-300',
]

export function SpecScrollStrip() {
  const trackRef = useRef<HTMLDivElement>(null)
  const groupRef = useRef<HTMLUListElement>(null)
  const hoverRef = useRef(false)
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
    let lastScroll = window.scrollY || document.documentElement.scrollTop || 0
    let velocity = 0
    let hoverEase = 0
    let offset = (((lastScroll * 0.42) % Math.max(groupWidth, 1)) + groupWidth) % Math.max(groupWidth, 1)

    const draw = () => {
      frame = 0
      if (!visible || document.hidden || groupWidth <= 0) return
      const scrolled = window.scrollY || document.documentElement.scrollTop || 0
      const delta = scrolled - lastScroll
      lastScroll = scrolled
      velocity += (delta - velocity) * 0.18
      hoverEase += ((hoverRef.current ? 1 : 0) - hoverEase) * 0.1

      // Kecepatan dasar mengikuti scroll, ditambah boost halus dari velocity.
      const boost = Math.min(Math.abs(velocity) * 0.09, 1.15)
      offset += delta * 0.42 * (1 + boost) * (1 - hoverEase)
      offset = ((offset % groupWidth) + groupWidth) % groupWidth

      const skew = Math.max(-2.4, Math.min(2.4, -velocity * 0.18)) * (1 - hoverEase)
      track.style.transform = `translate3d(${-offset.toFixed(2)}px, 0, 0) skewX(${skew.toFixed(3)}deg)`
      frame = requestAnimationFrame(draw)
    }

    const start = () => {
      if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw)
    }
    const stop = () => {
      if (frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
    }

    const handleVisibility = () => {
      if (document.hidden) stop()
      else start()
    }

    let observer: IntersectionObserver | undefined
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting)
          if (visible) start()
          else stop()
        },
        { rootMargin: '80px 0px' },
      )
      observer.observe(track)
    }

    const resizeObserver = new ResizeObserver(() => {
      groupWidth = group.getBoundingClientRect().width
    })
    resizeObserver.observe(group)

    document.addEventListener('visibilitychange', handleVisibility)
    start()

    return () => {
      stop()
      observer?.disconnect()
      resizeObserver.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [reduced])

  return (
    <div
      className="overflow-hidden border-y border-line bg-surface py-4"
      onPointerEnter={() => {
        hoverRef.current = true
      }}
      onPointerLeave={() => {
        hoverRef.current = false
      }}
    >
      <div ref={trackRef} className="flex w-max items-center will-change-transform">
        {[0, 1, 2].map((copy) => (
          <ul
            key={copy}
            ref={copy === 0 ? groupRef : undefined}
            className="flex shrink-0 items-center"
            aria-hidden={copy > 0 ? true : undefined}
          >
            {SPEC_ITEMS.map((item, index) => (
              <li key={item} className="flex items-center gap-3 px-5 sm:px-7">
                <span
                  className={`size-2 shrink-0 rounded-[2px] ${DOT_COLORS[index % DOT_COLORS.length]}`}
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
