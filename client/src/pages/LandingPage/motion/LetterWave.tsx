import { Fragment, type CSSProperties } from 'react'

interface LetterWaveProps {
  text: string
  className?: string
  baseDelay?: number
  step?: number
}

export function LetterWave({
  text,
  className = '',
  baseDelay = 0,
  step = 18,
}: LetterWaveProps) {
  const words = text.split(' ')
  let letterIndex = 0

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((word, wordIndex) => (
          <Fragment key={`${word}-${wordIndex}`}>
            <span className="inline-block whitespace-nowrap">
              {Array.from(word).map((char, charIndex) => {
                const delay = baseDelay + letterIndex * step
                letterIndex += 1
                return (
                  <span
                    key={`${char}-${charIndex}`}
                    className="letter-wave-char"
                    style={{ '--letter-delay': `${delay}ms` } as CSSProperties}
                  >
                    {char}
                  </span>
                )
              })}
            </span>
            {wordIndex < words.length - 1 ? ' ' : null}
          </Fragment>
        ))}
      </span>
    </span>
  )
}
