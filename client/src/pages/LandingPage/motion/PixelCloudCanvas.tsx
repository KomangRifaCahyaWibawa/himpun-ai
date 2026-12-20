import { useEffect, useRef } from 'react'
import { useReducedMotion } from './useReducedMotion'

const PIXEL_COLORS: Record<string, string> = {
  a: '#FFFFFF',
  b: '#F0FDF4',
  c: '#DCFCE7',
  d: '#BBF7D0',
  e: '#86EFAC',
  f: '#34D399',
  g: '#059669',
}

const CLOUD_WIDE = [
  '.....aaaa.......',
  '...aabbbbaa.....',
  '.aabbcccccbbaa..',
  'abbccddddddccbba',
  'abccddddeeddccba',
  '.abcdddeffeddca.',
]

const CLOUD_SMALL = [
  '....aaaa....',
  '..aabbbbaa..',
  '.abbccddbba.',
  'abccddeeddca',
  '.abcddeedca.',
]

const CLOUD_MINI = [
  '...aaaa...',
  '.aabbbbaa.',
  'abccddccba',
  '.abcddcba.',
]

const CLOUDS = [
  { shape: CLOUD_WIDE, x: 0.08, y: 0.2, speed: 4.5, opacity: 0.82 },
  { shape: CLOUD_SMALL, x: 0.52, y: 0.26, speed: -5, opacity: 0.72 },
  { shape: CLOUD_WIDE, x: 0.7, y: 0.68, speed: 3.2, opacity: 0.68 },
  { shape: CLOUD_SMALL, x: 0.3, y: 0.76, speed: 4, opacity: 0.62 },
  { shape: CLOUD_MINI, x: 0.42, y: 0.46, speed: -2.5, opacity: 0.55 },
]

export function PixelCloudCanvas({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    if (!context) return

    let width = 0
    let height = 0
    let frame = 0
    let visible = true
    const startTime = performance.now()

    const draw = (now: number) => {
      if (width <= 0 || height <= 0) return
      const time = reduced ? 0 : (now - startTime) / 1000
      const block = Math.max(8, Math.min(20, Math.floor(width / 64)))
      const speedScale = block / 20

      context.clearRect(0, 0, width, height)
      for (const cloud of CLOUDS) {
        const columns = Math.max(...cloud.shape.map((row) => row.length))
        const rows = cloud.shape.length
        const cloudWidth = columns * block
        const cloudHeight = rows * block
        const span = width + cloudWidth
        const rawX = cloud.x * span + time * cloud.speed * speedScale
        const x = ((rawX % span) + span) % span - cloudWidth
        const y = cloud.y * height - cloudHeight / 2
        const startX = Math.round(x)
        const startY = Math.round(y)

        context.globalAlpha = cloud.opacity
        for (let row = 0; row < rows; row += 1) {
          const shapeRow = cloud.shape[row]
          for (let col = 0; col < shapeRow.length; col += 1) {
            const color = PIXEL_COLORS[shapeRow[col]]
            if (!color) continue
            context.fillStyle = color
            context.fillRect(startX + col * block, startY + row * block, block, block)
          }
        }
      }
      context.globalAlpha = 1
    }

    const stop = () => {
      if (frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
    }

    const tick = (now: number) => {
      frame = 0
      draw(now)
      if (!reduced && visible && !document.hidden) {
        frame = requestAnimationFrame(tick)
      }
    }

    const start = () => {
      if (frame || reduced || !visible || document.hidden) return
      frame = requestAnimationFrame(tick)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return
      width = rect.width
      height = rect.height
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const pixelWidth = Math.round(width * dpr)
      const pixelHeight = Math.round(height * dpr)
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth
        canvas.height = pixelHeight
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw(performance.now())
      start()
    }

    let intersectionObserver: IntersectionObserver | undefined
    if ('IntersectionObserver' in window) {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting)
          if (visible) {
            draw(performance.now())
            start()
          } else {
            stop()
          }
        },
        { rootMargin: '80px 0px' },
      )
      intersectionObserver.observe(canvas)
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas.parentElement ?? canvas)

    const handleVisibility = () => {
      if (document.hidden) {
        stop()
      } else {
        draw(performance.now())
        start()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)

    resize()
    start()

    return () => {
      stop()
      intersectionObserver?.disconnect()
      resizeObserver.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [reduced])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`.trim()}
    />
  )
}
