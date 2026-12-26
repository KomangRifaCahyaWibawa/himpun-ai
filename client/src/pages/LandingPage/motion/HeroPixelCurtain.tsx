import { useLayoutEffect, useRef } from 'react'
import {
  HERO_EMBLEM_BASE,
  HERO_EMBLEM_COLORS,
  HERO_EMBLEM_ROWS,
} from './heroEmblem'

const PHASE1_END = 1.5
const PHASE2_END = 2.6
const EXPAND_START = 0.28

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

const PALETTE_TOKENS = [
  { token: '--color-brand-dark', fallback: '#14532d' },
  { token: '--color-brand', fallback: '#166534' },
  { token: '--color-brand-accent', fallback: '#059669' },
  { token: '--color-pixel-4', fallback: '#34d399' },
  { token: '--color-pixel-3', fallback: '#86efac' },
  { token: '--color-pixel-2', fallback: '#bbf7d0' },
  { token: '--color-brand-light', fallback: '#dcfce7' },
  { token: '--color-cloud', fallback: '#f0fdf4' },
]

interface Cell {
  x: number
  y: number
  cx: number
  cy: number
  colorIndex: number
  alpha: number
  expandAt: number
  dissolveAt: number
}

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value))
const lerp = (from: number, to: number, amount: number) =>
  from + (to - from) * amount
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp((value - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

function hash(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  n = Math.imul(n ^ (n >> 13), 1274126177)
  return ((n ^ (n >> 16)) >>> 0) / 4294967295
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy)
  const b = hash(ix + 1, iy)
  const c = hash(ix, iy + 1)
  const d = hash(ix + 1, iy + 1)
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy)
}

function readToken(token: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback
  const value = window.getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  return value || fallback
}

function roundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  radius: number,
) {
  const r = Math.min(radius, size / 2)
  context.beginPath()
  context.moveTo(x + r, y)
  context.arcTo(x + size, y, x + size, y + size, r)
  context.arcTo(x + size, y + size, x, y + size, r)
  context.arcTo(x, y + size, x, y, r)
  context.arcTo(x, y, x + size, y, r)
  context.closePath()
}

interface Palette {
  shades: string[]
  tile: string
  emblem: Record<string, string>
}

function readPalette(): Palette {
  const shades = PALETTE_TOKENS.map(({ token, fallback }) =>
    readToken(token, fallback),
  )
  const tile = readToken(HERO_EMBLEM_BASE.tile.token, HERO_EMBLEM_BASE.tile.fallback)
  const emblem: Record<string, string> = {}
  for (const [key, color] of Object.entries(HERO_EMBLEM_COLORS)) {
    emblem[key] = readToken(color.token, color.fallback)
  }
  return { shades, tile, emblem }
}

function drawEmblem(
  context: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  size: number,
  palette: Palette,
) {
  const left = centerX - size / 2
  const top = centerY - size / 2
  context.fillStyle = palette.tile
  roundRect(context, left, top, size, size * 0.16)
  context.fill()

  const padding = size * 0.12
  const content = size - padding * 2
  const gap = content * 0.025
  const cell = (content - gap * 4) / 5
  for (let row = 0; row < HERO_EMBLEM_ROWS.length; row += 1) {
    const pattern = HERO_EMBLEM_ROWS[row]
    for (let col = 0; col < pattern.length; col += 1) {
      const color = palette.emblem[pattern[col]]
      if (!color) continue
      context.fillStyle = color
      context.fillRect(
        left + padding + col * (cell + gap),
        top + padding + row * (cell + gap),
        cell,
        cell,
      )
    }
  }
}

export function HeroPixelCurtain() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useLayoutEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    const palette = readPalette()
    let width = 0
    let height = 0
    let cellSize = 12
    let cells: Cell[] = []
    let seedX = 0
    let seedY = 0
    let boxSize = 28
    let frame = 0
    let start = 0

    const rebuild = () => {
      const rect = canvas.getBoundingClientRect()
      width = rect.width
      height = rect.height
      if (width <= 0 || height <= 0) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const pixelWidth = Math.round(width * dpr)
      const pixelHeight = Math.round(height * dpr)
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth
        canvas.height = pixelHeight
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0)

      cellSize = Math.max(
        10,
        Math.round(Math.sqrt((width * height) / 8000)),
      )
      const columns = Math.ceil(width / cellSize)
      const rows = Math.ceil(height / cellSize)
      seedX = width * 0.5
      seedY = height * 0.34
      let maxSeedDistance = 1
      let maxCenterDistance = 1
      for (const [x, y] of [
        [0, 0],
        [width, 0],
        [0, height],
        [width, height],
      ]) {
        maxSeedDistance = Math.max(
          maxSeedDistance,
          Math.hypot(x - seedX, y - seedY),
        )
        maxCenterDistance = Math.max(
          maxCenterDistance,
          Math.hypot(x - width / 2, y - height / 2),
        )
      }

      const nextCells: Cell[] = []
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < columns; col += 1) {
          const x = col * cellSize
          const y = row * cellSize
          const cx = x + cellSize / 2
          const cy = y + cellSize / 2
          const seedDistance = Math.hypot(cx - seedX, cy - seedY) / maxSeedDistance
          const centerDistance =
            Math.hypot(cx - width / 2, cy - height / 2) / maxCenterDistance
          const noise =
            valueNoise(col * 0.13 + 7, row * 0.13 + 3) * 0.65 +
            valueNoise(col * 0.31 + 1, row * 0.31 + 9) * 0.35
          const dither = (BAYER[(row & 3) * 4 + (col & 3)] + 0.5) / 16
          const tone = clamp(
            seedDistance * 0.86 + (noise - 0.5) * 0.42 + (dither - 0.5) * 0.12,
          )
          nextCells.push({
            x,
            y,
            cx,
            cy,
            colorIndex: Math.min(
              palette.shades.length - 1,
              Math.floor(tone * palette.shades.length),
            ),
            alpha: 0.86 + noise * 0.14,
            expandAt: clamp(seedDistance * 0.78 + dither * 0.14 + noise * 0.08),
            dissolveAt: clamp(centerDistance * 0.88 + dither * 0.12),
          })
        }
      }
      cells = nextCells

      const slot = document.querySelector<HTMLElement>('[data-hero-emblem-slot]')
      const slotRect = slot?.getBoundingClientRect()
      boxSize =
        slotRect && slotRect.width > 0
          ? slotRect.width
          : Math.max(24, Math.min(width, height) * 0.05)
    }

    const drawSeed = (time: number, opacity = 1) => {
      const appear = 0.65 + 0.35 * clamp(time / 0.18)
      const pulse = 1 + Math.sin(clamp(time / EXPAND_START) * Math.PI) * 0.28
      const size = cellSize * (1.75 + appear * 0.55) * pulse
      context.globalAlpha = appear * opacity
      context.fillStyle = palette.shades[0]
      context.fillRect(
        Math.round(seedX - size / 2),
        Math.round(seedY - size / 2),
        Math.round(size),
        Math.round(size),
      )
      context.globalAlpha = 1
    }

    const drawExpand = (time: number) => {
      if (time < EXPAND_START) {
        drawSeed(time)
        return
      }
      const progress = easeInOutCubic(
        clamp((time - EXPAND_START) / (PHASE1_END - EXPAND_START)),
      )
      const seedFade = 1 - smoothstep(0.05, 0.16, progress)
      if (seedFade > 0) drawSeed(time, seedFade)
      const gap = cellSize >= 12 ? 1 : 0
      const pull = 1.14
      for (const cell of cells) {
        const appear = clamp((progress * pull - cell.expandAt) / 0.12)
        if (appear <= 0) continue
        const size = (cellSize - gap) * (0.55 + 0.45 * appear)
        const inset = (cellSize - size) / 2
        context.globalAlpha = cell.alpha * appear
        context.fillStyle = palette.shades[cell.colorIndex]
        context.fillRect(
          Math.round(cell.x + inset),
          Math.round(cell.y + inset),
          Math.ceil(size),
          Math.ceil(size),
        )
      }
      context.globalAlpha = 1
    }

    const drawCollapse = (time: number) => {
      const progress = clamp((time - PHASE1_END) / (PHASE2_END - PHASE1_END))
      const centerX = width / 2
      const centerY = height / 2
      const gap = cellSize >= 12 ? 1 : 0
      const pull = easeInOutCubic(progress) * 0.92
      const shrink = 1 - 0.55 * progress
      for (const cell of cells) {
        const local = clamp(
          (progress - (1 - cell.dissolveAt) * 0.78) / 0.22,
        )
        if (local >= 1) continue
        const cx = lerp(cell.cx, centerX, pull)
        const cy = lerp(cell.cy, centerY, pull)
        const size = Math.max(1, (cellSize - gap) * shrink)
        context.globalAlpha = cell.alpha * (1 - local)
        context.fillStyle = palette.shades[cell.colorIndex]
        context.fillRect(
          Math.round(cx - size / 2),
          Math.round(cy - size / 2),
          Math.ceil(size),
          Math.ceil(size),
        )
      }
      context.globalAlpha = 1

      const boxProgress = smoothstep(0.7, 1, progress)
      if (boxProgress > 0) {
        const size = boxSize * (0.42 + 0.58 * boxProgress)
        context.globalAlpha = boxProgress
        drawEmblem(context, centerX, centerY, size, palette)
        context.globalAlpha = 1
      }
    }

    const draw = (now: number) => {
      if (!start) start = now
      if (width <= 0 || height <= 0) return
      const time = (now - start) / 1000
      context.clearRect(0, 0, width, height)
      if (time < PHASE1_END) {
        drawExpand(time)
      } else {
        drawCollapse(Math.min(time, PHASE2_END))
      }
    }

    const tick = (now: number) => {
      frame = 0
      draw(now)
      const time = (now - start) / 1000
      if (time < PHASE2_END) {
        frame = requestAnimationFrame(tick)
      }
    }

    rebuild()
    const initial = performance.now()
    start = initial
    draw(initial)
    frame = requestAnimationFrame(tick)

    const resizeObserver = new ResizeObserver(() => {
      rebuild()
    })
    resizeObserver.observe(canvas)
    const handleVisibility = () => {
      if (document.hidden) {
        if (frame) {
          cancelAnimationFrame(frame)
          frame = 0
        }
      } else if (!frame) {
        frame = requestAnimationFrame(tick)
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    document.fonts?.ready.then(rebuild).catch(() => {})

    return () => {
      if (frame) cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
      context.clearRect(0, 0, width, height)
    }
  }, [])

  return (
    <div
      className="hero-curtain fixed inset-0 z-[100] bg-canvas"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="size-full" />
    </div>
  )
}
