import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useReducedMotion } from './useReducedMotion'

interface PixelSweepHeadingProps {
  children: ReactNode
  id?: string
  className?: string
  as?: 'h1' | 'h2' | 'h3'
}

export function PixelSweepHeading({
  children,
  id,
  className = '',
  as: Tag = 'h2',
}: PixelSweepHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null)
  const reduced = useReducedMotion()

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    if (reduced || !('IntersectionObserver' in window)) {
      element.removeAttribute('data-sweep')
      return
    }

    let timer = 0
    let frame = 0
    element.setAttribute('data-sweep', 'armed')
    // Paksa browser membaca state armed sebelum transisi dijalankan.
    void element.offsetWidth

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        frame = requestAnimationFrame(() => {
          frame = 0
          element.setAttribute('data-sweep', 'running')
          timer = window.setTimeout(() => {
            element.setAttribute('data-sweep', 'done')
            timer = 0
          }, 900)
        })
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.01 },
    )
    observer.observe(element)

    return () => {
      observer.disconnect()
      if (frame) cancelAnimationFrame(frame)
      if (timer) clearTimeout(timer)
    }
  }, [reduced])

  return (
    <Tag ref={ref} id={id} className={`sweep-heading relative ${className}`}>
      <span className="sweep-text block">{children}</span>
      <span className="sweep-pixel" aria-hidden="true" />
    </Tag>
  )
}
