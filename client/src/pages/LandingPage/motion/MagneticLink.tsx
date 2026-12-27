import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import { gsap } from './gsap'
import { useReducedMotion } from './useReducedMotion'

interface MagneticLinkProps {
  to: string
  className?: string
  children: ReactNode
  'aria-label'?: string
}

/** Tautan CTA dengan tarikan magnetik halus mengikuti pointer. */
export function MagneticLink({
  to,
  className = '',
  children,
  'aria-label': ariaLabel,
}: MagneticLinkProps) {
  const ref = useRef<HTMLAnchorElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const element = ref.current
    if (!element || reduced) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return
    }

    const xTo = gsap.quickTo(element, 'x', {
      duration: 0.45,
      ease: 'power3.out',
    })
    const yTo = gsap.quickTo(element, 'y', {
      duration: 0.45,
      ease: 'power3.out',
    })

    const handleMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const dx = event.clientX - (rect.left + rect.width / 2)
      const dy = event.clientY - (rect.top + rect.height / 2)
      xTo(Math.max(-9, Math.min(9, dx * 0.22)))
      yTo(Math.max(-6, Math.min(6, dy * 0.28)))
    }
    const handleLeave = () => {
      xTo(0)
      yTo(0)
    }

    element.addEventListener('pointermove', handleMove)
    element.addEventListener('pointerleave', handleLeave)
    return () => {
      element.removeEventListener('pointermove', handleMove)
      element.removeEventListener('pointerleave', handleLeave)
      gsap.killTweensOf(element)
      gsap.set(element, { clearProps: 'transform' })
    }
  }, [reduced])

  return (
    <Link
      ref={ref}
      to={to}
      aria-label={ariaLabel}
      className={`magnetic-cta ${className}`.trim()}
    >
      {children}
    </Link>
  )
}
