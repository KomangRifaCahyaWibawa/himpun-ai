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
    element.setAttribute('data-odometer', 'armed')
    void element.offsetWidth

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        element.setAttribute('data-odometer', 'running')
        timer = window.setTimeout(() => {
          element.setAttribute('data-odometer', 'done')
          timer = 0
        }, 1300)
      },
      { threshold: 0.25 },
    )
    observer.observe(element)

    return () => {
      observer.disconnect()
      if (timer) clearTimeout(timer)
    }
  }, [reduced])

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
