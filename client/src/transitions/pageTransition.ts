import { gsap, ScrollTrigger } from '../pages/LandingPage/motion/gsap'
import {
  resetLandingScroll,
  setLandingScrollLocked,
} from '../pages/LandingPage/motion/landingScroll'
import { router } from '../routes/router'

/**
 * Transisi halaman global dua tier (lihat Design.md):
 * - Tier 1 "curtain": sapuan tirai hijau forest untuk alur public/auth
 *   (Landing ↔ Login/Daftar), total ~0.64s dengan easing power3.inOut.
 * - Tier 2 "fade": cross-fade + geser vertikal 12px + scale 0.985 untuk
 *   alur yang melibatkan /app (Login → Dashboard, navigasi internal),
 *   total ~0.3s.
 * Selama transisi: Lenis dihentikan, klik link internal ditelan (anti
 * double-trigger), scroll di-reset ke (0,0) tepat saat layar tertutup,
 * lalu Lenis dijalankan dan ScrollTrigger di-refresh setelah halaman
 * baru selesai masuk. Back/Forward membatalkan transisi yang berjalan.
 */

const APP_PATH = /^\/app(\/|$)/
const ROUTE_READY_TIMEOUT_MS = 3000

let transitioning = false
let transitionSeq = 0

export function isPageTransitioning(): boolean {
  return transitioning
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Tier 1 hanya untuk perpindahan antar halaman public/auth. */
function isCurtainTransition(from: string, to: string): boolean {
  return !APP_PATH.test(from) && !APP_PATH.test(to)
}

function routeReady(target: string): boolean {
  const location = router.state.location
  return (
    location.pathname + location.search === target &&
    router.state.navigation.state === 'idle'
  )
}

/** Tunggu rute baru selesai dimuat (lazy chunk) + satu frame untuk render React. */
function waitForRoute(target: string): Promise<void> {
  return new Promise((resolve) => {
    const start = performance.now()
    const tick = () => {
      if (routeReady(target) || performance.now() - start > ROUTE_READY_TIMEOUT_MS) {
        requestAnimationFrame(() => resolve())
        return
      }
      requestAnimationFrame(tick)
    }
    tick()
  })
}

/** Promise selesai juga saat tween di-kill (onInterrupt) agar tidak menggantung. */
function tweenTo(target: Element, vars: gsap.TweenVars): Promise<void> {
  return new Promise((resolve) => {
    gsap.to(target, { ...vars, onComplete: resolve, onInterrupt: resolve })
  })
}

function tweenFromTo(
  target: Element,
  fromVars: gsap.TweenVars,
  toVars: gsap.TweenVars,
): Promise<void> {
  return new Promise((resolve) => {
    gsap.fromTo(target, fromVars, {
      ...toVars,
      onComplete: resolve,
      onInterrupt: resolve,
    })
  })
}

async function runCurtain(
  target: string,
  replace: boolean,
  id: number,
): Promise<void> {
  const root = document.getElementById('page-transition')
  const curtain = root?.querySelector<HTMLElement>('.pt-curtain')
  if (!root || !curtain) {
    resetLandingScroll()
    router.navigate(target, { replace })
    return
  }
  try {
    gsap.set(root, { visibility: 'visible' })
    await tweenFromTo(
      curtain,
      { yPercent: -101 },
      { yPercent: 0, duration: 0.34, ease: 'power3.inOut' },
    )
    if (id !== transitionSeq) return
    // Titik puncak: layar tertutup penuh — reset scroll lalu pindah rute.
    resetLandingScroll()
    router.navigate(target, { replace })
    await waitForRoute(target)
    if (id !== transitionSeq) return
    await tweenFromTo(
      curtain,
      { yPercent: 0 },
      { yPercent: 101, duration: 0.3, ease: 'power3.inOut' },
    )
  } finally {
    if (id === transitionSeq) {
      gsap.set(curtain, { yPercent: -101 })
      gsap.set(root, { visibility: 'hidden' })
    }
  }
}

async function runFade(
  target: string,
  replace: boolean,
  id: number,
): Promise<void> {
  const page = document.getElementById('pt-page')
  if (!page) {
    resetLandingScroll()
    router.navigate(target, { replace })
    return
  }
  try {
    await tweenTo(page, {
      opacity: 0,
      y: -8,
      duration: 0.12,
      ease: 'power2.in',
    })
    if (id !== transitionSeq) return
    resetLandingScroll()
    router.navigate(target, { replace })
    await waitForRoute(target)
    if (id !== transitionSeq) return
    await tweenFromTo(
      page,
      { opacity: 0, y: 12, scale: 0.985 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.18,
        ease: 'power2.out',
        clearProps: 'all',
      },
    )
  } finally {
    if (id === transitionSeq) gsap.set(page, { clearProps: 'all' })
  }
}

export interface NavigateTransitionOptions {
  replace?: boolean
}

/**
 * Pindah rute dengan transisi. Aman dipanggil dari handler klik maupun
 * programatik (submit login/daftar, logout). Klik saat transisi sedang
 * berjalan atau menuju rute yang sama diabaikan.
 */
export function navigateWithTransition(
  to: string,
  { replace = false }: NavigateTransitionOptions = {},
): void {
  if (transitioning) return
  const url = new URL(to, window.location.href)
  const target = url.pathname + url.search
  if (target === window.location.pathname + window.location.search) return

  transitioning = true
  const id = ++transitionSeq
  setLandingScrollLocked(true)

  if (prefersReducedMotion()) {
    // Perpindahan instan untuk reduced motion; tanpa overlay/gerakan.
    try {
      resetLandingScroll()
      router.navigate(target, { replace })
    } finally {
      setLandingScrollLocked(false)
      requestAnimationFrame(() => ScrollTrigger.refresh())
      transitioning = false
    }
    return
  }

  const curtain = isCurtainTransition(window.location.pathname, url.pathname)
  void (curtain ? runCurtain(target, replace, id) : runFade(target, replace, id))
    .catch(() => {})
    .finally(() => {
      if (id !== transitionSeq) return
      setLandingScrollLocked(false)
      ScrollTrigger.refresh()
      transitioning = false
    })
}

/** Back/Forward saat transisi berjalan: hentikan tween dan pulihkan layar. */
function abortActiveTransition(): void {
  transitionSeq += 1
  const root = document.getElementById('page-transition')
  const curtain = root?.querySelector<HTMLElement>('.pt-curtain')
  const page = document.getElementById('pt-page')
  if (curtain) {
    gsap.killTweensOf(curtain)
    gsap.set(curtain, { yPercent: -101 })
  }
  if (page) {
    gsap.killTweensOf(page)
    gsap.set(page, { clearProps: 'all' })
  }
  if (root) gsap.set(root, { visibility: 'hidden' })
  if (transitioning) {
    transitioning = false
    setLandingScrollLocked(false)
    ScrollTrigger.refresh()
  }
}

/**
 * Intersepsi global semua klik <a> internal (termasuk <Link> React Router
 * — handler internalnya berhenti karena event sudah defaultPrevented di
 * fase capture, sedang onClick custom tetap berjalan). Dipasang sekali di
 * root; anchor '#...', tautan eksternal, dan link ke halaman yang sama
 * dibiarkan lewat.
 */
export function installPageTransitionLinks(): () => void {
  const handleClickCapture = (event: MouseEvent) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return
    }
    const target = event.target
    const anchor =
      target instanceof Element
        ? target.closest<HTMLAnchorElement>('a[href]')
        : null
    if (!anchor) return
    const href = anchor.getAttribute('href') ?? ''
    if (
      !href ||
      href.startsWith('#') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      anchor.hasAttribute('download') ||
      anchor.hasAttribute('data-no-transition') ||
      anchor.target === '_blank' ||
      anchor.relList.contains('external')
    ) {
      return
    }
    const url = new URL(href, window.location.href)
    if (url.origin !== window.location.origin) return

    const destination = url.pathname + url.search
    // Link ke halaman yang sama dibiarkan mengikuti perilaku bawaannya
    // (mis. logo Himpun di landing yang berfungsi scroll ke atas).
    if (
      !transitioning &&
      destination === window.location.pathname + window.location.search
    ) {
      return
    }
    // Cegah navigasi ganda saat transisi masih berjalan.
    event.preventDefault()
    if (transitioning) return
    navigateWithTransition(destination)
  }

  document.addEventListener('click', handleClickCapture, true)
  window.addEventListener('popstate', abortActiveTransition)
  return () => {
    document.removeEventListener('click', handleClickCapture, true)
    window.removeEventListener('popstate', abortActiveTransition)
  }
}
