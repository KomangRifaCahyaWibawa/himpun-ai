import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { useReducedMotion } from './useReducedMotion'

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
const numberFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

interface PriceOdometerProps {
  value: number
  oldValue?: number
  prefix?: string
  suffix?: string
  label?: string
  className?: string
}

export function PriceOdometer({
  value,
  oldValue,
  prefix = '',
  suffix = '',
  label,
  className = '',
}: PriceOdometerProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    if (reduced || !('IntersectionObserver' in window)) {
      element.removeAttribute('data-odometer')
      return
    }

    let timer = 0
    let frame = 0
    let mode: 'armed' | 'running' | 'done' = 'armed'
    element.setAttribute('data-odometer', 'armed')
    // Paksa browser membaca state armed sebelum transisi dijalankan.
    void element.offsetWidth

    const finish = () => {
      if (mode === 'done') return
      mode = 'done'
      if (timer) window.clearTimeout(timer)
      timer = 0
      element.setAttribute('data-odometer', 'done')
    }

    const start = () => {
      if (mode !== 'armed') return
      mode = 'running'
      element.setAttribute('data-odometer', 'running')
      timer = window.setTimeout(finish, 1250)
    }

    const check = () => {
      frame = 0
      if (mode === 'done') return
      const rect = element.getBoundingClientRect()
      const viewportHeight =
        window.innerHeight || document.documentElement.clientHeight || 1
      // Already scrolled past (fast scroll / anchor jump / reload di bawah):
      // langsung snap ke angka final, jangan biarkan tersangkut di angka awal.
      if (rect.bottom <= 0) {
        finish()
        return
      }
      if (rect.top <= viewportHeight * 0.9) start()
    }

    check()

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) start()
          else if (entry.boundingClientRect.top < 0) finish()
        }
      },
      { threshold: 0.15 },
    )
    observer.observe(element)

    const schedule = () => {
      if (mode === 'done' || frame) return
      frame = requestAnimationFrame(check)
    }
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)

    return () => {
      observer.disconnect()
      if (frame) cancelAnimationFrame(frame)
      if (timer) window.clearTimeout(timer)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [reduced, value, oldValue])

  const targetDigits = Math.round(Math.abs(value)).toString().split('')
  const oldDigits =
    oldValue !== undefined
      ? Math.round(Math.abs(oldValue)).toString().split('')
      : []
  const digitOffset = oldValue !== undefined ? oldDigits.length - targetDigits.length : 0

  let digitIndex = 0
  const tokens = Array.from(numberFormatter.format(Math.round(Math.abs(value)))).map(
    (char, charIndex) => {
      if (!/\d/.test(char)) return { type: 'punct' as const, char, key: charIndex }
      const position = digitIndex
      digitIndex += 1
      const to = Number(char)
      const alignedOld = oldDigits[position + digitOffset]
      const from =
        oldValue !== undefined && alignedOld !== undefined
          ? Number(alignedOld)
          : to === 0
            ? 0
            : to - 1
      return {
        type: 'digit' as const,
        key: charIndex,
        from,
        to,
        delay: position * 55,
      }
    },
  )

  const oldText = oldValue !== undefined ? numberFormatter.format(Math.round(Math.abs(oldValue))) : ''
  const formattedValue = numberFormatter.format(Math.round(Math.abs(value)))
  const spokenSuffix = suffix.startsWith('/')
    ? ` per ${suffix.slice(1)}`
    : suffix
      ? ` ${suffix}`
      : ''
  const spokenValue = `${prefix}${formattedValue}${spokenSuffix}`
  const ariaLabel = `${label ? `${label}: ` : ''}${
    oldValue !== undefined ? `dari ${prefix}${oldText}${spokenSuffix} menjadi ` : ''
  }${spokenValue}`

  return (
    <span
      ref={ref}
      className={`odometer ${className}`.trim()}
      role="img"
      aria-label={ariaLabel}
    >
      {oldValue !== undefined ? (
        <span className="odometer-old" aria-hidden="true">
          {prefix ? <span className="odometer-affix">{prefix}</span> : null}
          <span>{oldText}</span>
          <span className="odometer-old-line" />
        </span>
      ) : null}

      <span className="odometer-main" aria-hidden="true">
        {prefix ? <span className="odometer-affix">{prefix}</span> : null}
        <span className="odometer-digits">
          {tokens.map((token) =>
            token.type === 'punct' ? (
              <span key={token.key} className="odometer-punct">
                {token.char}
              </span>
            ) : (
              <span
                key={token.key}
                className="odometer-col"
                style={
                  {
                    '--from': token.from,
                    '--to': token.to,
                    '--odometer-delay': `${token.delay}ms`,
                  } as CSSProperties
                }
              >
                <span className="odometer-strip">
                  {DIGITS.map((digit) => (
                    <span key={digit}>{digit}</span>
                  ))}
                </span>
              </span>
            ),
          )}
        </span>
        {suffix ? <span className="odometer-affix">{suffix}</span> : null}
      </span>
    </span>
  )
}
