import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { gsap } from './gsap'

interface HeroTiltProps {
  reduced: boolean
  children: ReactNode
}

/**
 * Kemiringan 3D ringan mengikuti pointer pada kartu kanan hero.
 * Hanya aktif untuk pointer presisi; perangkat sentuh & reduced motion
 * mendapat tampilan datar biasa.
 */
export function HeroTilt({ reduced, children }: HeroTiltProps) {
  const tiltRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = tiltRef.current
    if (!element || reduced) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return
    }

    gsap.set(element, { transformPerspective: 1100 })
    const rotateX = gsap.quickTo(element, 'rotationX', {
      duration: 0.55,
      ease: 'power3.out',
    })
    const rotateY = gsap.quickTo(element, 'rotationY', {
      duration: 0.55,
      ease: 'power3.out',
    })
    const scaleX = gsap.quickTo(element, 'scaleX', {
      duration: 0.5,
      ease: 'power3.out',
    })
    const scaleY = gsap.quickTo(element, 'scaleY', {
      duration: 0.5,
      ease: 'power3.out',
    })

    const handleMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const px = (event.clientX - rect.left) / rect.width - 0.5
      const py = (event.clientY - rect.top) / rect.height - 0.5
      rotateX(-py * 7)
      rotateY(px * 9)
      scaleX(1.012)
      scaleY(1.012)
    }
    const handleLeave = () => {
      rotateX(0)
      rotateY(0)
      scaleX(1)
      scaleY(1)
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
    <div ref={tiltRef} className="hero-tilt">
      {children}
    </div>
  )
}
