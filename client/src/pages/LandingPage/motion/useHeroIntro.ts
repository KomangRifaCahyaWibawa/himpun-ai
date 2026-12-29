import { useCallback, useEffect, useLayoutEffect, useState } from 'react'

export type HeroIntroStage = 'running' | 'revealed' | 'done'

export const HERO_REVEAL_MS = 2600
export const HERO_INTRO_MS = 3600

// Intro piksel hanya diputar sekali per sesi browser; navigasi ulang ke
// Landing Page dari halaman lain langsung menampilkan hero tanpa scroll-lock.
const INTRO_STORAGE_KEY = 'himpun:hero-intro-played'

function hasIntroPlayed(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function markIntroPlayed(): void {
  try {
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, '1')
  } catch {
    // Penyimpanan tidak tersedia (private mode dsb.) — intro tetap diputar.
  }
}

export function useHeroIntro(reduced: boolean): {
  stage: HeroIntroStage
  skip: () => void
} {
  const [stage, setStage] = useState<HeroIntroStage>(() =>
    reduced || hasIntroPlayed() ? 'done' : 'running',
  )
  const skip = useCallback(() => setStage('done'), [])

  useEffect(() => {
    if (reduced) return
    if (stage === 'running') {
      // Tandai sejak awal agar user yang berpindah halaman di tengah intro
      // tidak mendapatkan intro (dan scroll-lock) sekali lagi di sesi ini.
      markIntroPlayed()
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

  return { stage: effectiveStage, skip }
}
