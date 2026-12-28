import 'lenis/dist/lenis.css'
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './gsap'

let lenis: Lenis | null = null

const onTick = (time: number) => {
  lenis?.raf(time * 1000)
}

/** Lenis khusus Landing Page. Dipanggil di dalam effect LandingPage saja. */
export function initLandingScroll(): Lenis {
  if (lenis) return lenis
  const instance = new Lenis({
    autoRaf: false,
    lerp: 0.1,
    smoothWheel: true,
    syncTouch: false,
  })
  lenis = instance
  instance.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(onTick)
  gsap.ticker.lagSmoothing(0)
  return instance
}

export function destroyLandingScroll(): void {
  if (!lenis) return
  gsap.ticker.remove(onTick)
  gsap.ticker.lagSmoothing(500, 33)
  lenis.off('scroll', ScrollTrigger.update)
  lenis.destroy()
  lenis = null
}

export function setLandingScrollLocked(locked: boolean): void {
  if (!lenis) return
  if (locked) lenis.stop()
  else lenis.start()
}

/** Lompat instan ke (0,0), termasuk saat Lenis sedang di-stop. */
export function resetLandingScroll(): void {
  if (lenis) {
    lenis.scrollTo(0, { immediate: true, force: true })
    return
  }
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
}

export function scrollToPageTop(smooth = true): void {
  if (lenis) {
    lenis.scrollTo(0, { duration: smooth ? 1.05 : 0 })
    return
  }
  window.scrollTo({
    top: 0,
    left: 0,
    behavior: smooth ? 'smooth' : 'auto',
  })
}

export function scrollToSection(href: string): boolean {
  const target = document.querySelector<HTMLElement>(href)
  if (!target) return false
  if (lenis) {
    // scroll-mt-28 (112px) di tiap section sudah memberi jarak dari navbar.
    let offset = 0
    // Di desktop, section #ai-agent diawali scene ber-pin; lompat ke akhir pin
    // agar peta jaringan langsung tampil utuh, bukan masih ter-zoom di awal.
    if (
      href === '#ai-agent' &&
      window.matchMedia(
        '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
      ).matches
    ) {
      const spacer = target.querySelector<HTMLElement>(':scope > .pin-spacer')
      const pinned = spacer?.firstElementChild as HTMLElement | null
      if (spacer && pinned) {
        offset = spacer.offsetHeight - pinned.offsetHeight - 84
      }
    }
    lenis.scrollTo(target, { offset, duration: 1.05 })
    return true
  }
  target.scrollIntoView({ block: 'start' })
  return true
}
