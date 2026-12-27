import { useLayoutEffect, type RefObject } from 'react'
import { gsap } from './gsap'

/** Entrance elastis untuk heading & isi CTA saat masuk viewport. */
export function useCtaMotion(
  sectionRef: RefObject<HTMLElement | null>,
  reduced: boolean,
): void {
  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section || reduced) return

    const ctx = gsap.context(() => {
      const heading = section.querySelector<HTMLElement>('.cta-heading')
      const items = gsap.utils.toArray<HTMLElement>('.cta-reveal-item', section)
      if (!heading) return

      const tl = gsap.timeline({
        defaults: { ease: 'back.out(1.35)' },
        scrollTrigger: {
          trigger: section,
          start: 'top 78%',
          once: true,
        },
      })

      tl.from(
        heading,
        {
          y: 38,
          opacity: 0,
          scale: 0.955,
          transformOrigin: 'left bottom',
          duration: 0.8,
          immediateRender: false,
        },
        0,
      )
      tl.from(
        items,
        {
          y: 24,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          immediateRender: false,
        },
        0.12,
      )
    }, section)

    return () => ctx.revert()
  }, [sectionRef, reduced])
}
