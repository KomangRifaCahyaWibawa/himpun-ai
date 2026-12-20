import { useEffect, type RefObject } from 'react'
import { useReducedMotion } from './useReducedMotion'

interface ScrollProgressOptions {
  start?: number
  end?: number
  property?: string
}

/**
 * Menulis progres scroll elemen (0-1) langsung ke CSS custom property.
 * Tidak memakai React state supaya scroll tidak memicu re-render.
 */
export function useScrollProgress<T extends HTMLElement>(
  ref: RefObject<T | null>,
  { start = 0.85, end = 0.45, property = '--p' }: ScrollProgressOptions = {},
): void {
  const reduced = useReducedMotion()

  useEffect(() => {
    const element = ref.current
    if (!element) return

    if (reduced) {
      element.style.setProperty(property, '1')
      return
    }

    let frame = 0
    let visible = true

    const update = () => {
      frame = 0
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 1
      const rect = element.getBoundingClientRect()
      const denominator = (start - end) * viewportHeight || 1
      const raw = (start * viewportHeight - rect.top) / denominator
      const progress = Math.min(1, Math.max(0, raw))
      element.style.setProperty(property, progress.toFixed(3))
    }

    const cancel = () => {
      if (frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
    }

    const schedule = () => {
      if (!visible || document.hidden || frame) return
      frame = requestAnimationFrame(update)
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
        { rootMargin: '12% 0px 12% 0px' },
      )
      observer.observe(element)
    }

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    document.addEventListener('visibilitychange', handleVisibility)
    update()

    return () => {
      cancel()
      observer?.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [ref, start, end, property, reduced])
}
