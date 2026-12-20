import { useEffect, useRef, type RefObject } from 'react'
import { useReducedMotion } from './useReducedMotion'

// Garis pemicu = TRIGGER_RATIO x tinggi viewport.
// Naikkan nilai ini agar garis mulai/selesai lebih awal saat scroll ke bawah.
export const TRIGGER_RATIO = 0.55

interface TimelineProgressOptions {
  onActiveStepChange?: (step: number) => void
  triggerRatio?: number
}

/**
 * Menulis progres tiap segmen timeline (0-1) ke CSS variable --line-p.
 * Tidak memakai React state per frame; callback langkah aktif hanya
 * dipanggil saat langkah aktif benar-benar berubah.
 */
export function useTimelineProgress<T extends HTMLElement>(
  containerRef: RefObject<T | null>,
  {
    onActiveStepChange,
    triggerRatio = TRIGGER_RATIO,
  }: TimelineProgressOptions = {},
): void {
  const reduced = useReducedMotion()
  const onActiveStepChangeRef = useRef(onActiveStepChange)

  useEffect(() => {
    onActiveStepChangeRef.current = onActiveStepChange
  }, [onActiveStepChange])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const segments = Array.from(
      container.querySelectorAll<HTMLElement>('[data-timeline-segment]'),
    )
    if (segments.length === 0) return

    const circles = segments.map((segment) =>
      segment.querySelector<HTMLElement>('[data-timeline-circle]'),
    )

    const setCircleActive = (circle: HTMLElement | null, active: boolean) => {
      if (!circle) return
      if (active) circle.dataset.active = 'true'
      else delete circle.dataset.active
    }

    if (reduced) {
      segments.forEach((segment, index) => {
        segment.style.setProperty('--line-p', '1')
        setCircleActive(circles[index], true)
      })
      return
    }

    let frame = 0
    let visible = true

    const update = () => {
      frame = 0
      if (document.hidden) return

      const viewportHeight =
        window.innerHeight || document.documentElement.clientHeight || 1
      const triggerY = viewportHeight * triggerRatio
      let activeStep = 0
      let previousComplete = false
      let hasVisibleSegment = false

      for (let index = 0; index < segments.length; index += 1) {
        const segment = segments[index]
        const rect = segment.getBoundingClientRect()
        if (rect.height <= 0) continue

        hasVisibleSegment = true
        const progress = Math.min(
          1,
          Math.max(0, (triggerY - rect.top) / rect.height),
        )
        segment.style.setProperty('--line-p', progress.toFixed(4))

        const circleActive = index === 0 ? progress > 0 : previousComplete
        if (circleActive) activeStep = index
        setCircleActive(circles[index], circleActive)
        previousComplete = progress >= 1
      }

      if (hasVisibleSegment) {
        onActiveStepChangeRef.current?.(activeStep)
      }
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
        { rootMargin: '15% 0px 15% 0px' },
      )
      observer.observe(container)
    }

    const resizeObserver = new ResizeObserver(schedule)
    resizeObserver.observe(container)

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    document.addEventListener('visibilitychange', handleVisibility)
    update()

    return () => {
      cancel()
      observer?.disconnect()
      resizeObserver.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [containerRef, reduced, triggerRatio])
}
