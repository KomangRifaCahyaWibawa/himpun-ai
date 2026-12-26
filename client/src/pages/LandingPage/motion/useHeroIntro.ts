import { useEffect, useLayoutEffect, useState } from 'react'

export type HeroIntroStage = 'running' | 'revealed' | 'done'

export const HERO_REVEAL_MS = 2600
export const HERO_INTRO_MS = 3600

export function useHeroIntro(reduced: boolean): HeroIntroStage {
  const [stage, setStage] = useState<HeroIntroStage>(
    reduced ? 'done' : 'running',
  )

  useEffect(() => {
    if (reduced) return
    if (stage === 'running') {
      const timer = window.setTimeout(() => setStage('revealed'), HERO_REVEAL_MS)
      return () => window.clearTimeout(timer)
    }
    if (stage === 'revealed') {
      const timer = window.setTimeout(
        () => setStage('done'),
        HERO_INTRO_MS - HERO_REVEAL_MS,
      )
      return () => window.clearTimeout(timer)
    }
  }, [reduced, stage])

  const effectiveStage: HeroIntroStage = reduced ? 'done' : stage
  const locked = effectiveStage === 'running' || effectiveStage === 'revealed'

  useLayoutEffect(() => {
    if (!locked) return
    const html = document.documentElement
    html.classList.add('hero-intro-lock')
    const prevent = (event: Event) => event.preventDefault()
    window.addEventListener('wheel', prevent, { passive: false })
    window.addEventListener('touchmove', prevent, { passive: false })
    return () => {
      html.classList.remove('hero-intro-lock')
      window.removeEventListener('wheel', prevent)
      window.removeEventListener('touchmove', prevent)
    }
  }, [locked])

  return effectiveStage
}
