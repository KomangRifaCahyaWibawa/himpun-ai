import { useRef, type CSSProperties } from 'react'
import { useScrollProgress } from './useScrollProgress'

interface ScrollScrubTextProps {
  text: string
  keywords?: string[]
  className?: string
}

interface ScrubToken {
  text: string
  keyword: boolean
}

const EDGE_PUNCTUATION = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu

function normalizeWord(word: string): string {
  return word.toLowerCase().replace(EDGE_PUNCTUATION, '')
}

function tokenize(text: string, keywords: string[]): ScrubToken[] {
  const words = text.trim().split(/\s+/)
  const orderedKeywords = [...keywords]
    .map((keyword) => keyword.trim().toLowerCase())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((keyword) => keyword.split(/\s+/))

  const tokens: ScrubToken[] = []
  let index = 0

  while (index < words.length) {
    let matchedParts = 0
    for (const parts of orderedKeywords) {
      const matches = parts.every(
        (part, offset) => normalizeWord(words[index + offset] ?? '') === part,
      )
      if (matches) {
        matchedParts = parts.length
        break
      }
    }

    if (matchedParts > 0) {
      tokens.push({
        text: words.slice(index, index + matchedParts).join(' '),
        keyword: true,
      })
      index += matchedParts
    } else {
      tokens.push({ text: words[index], keyword: false })
      index += 1
    }
  }

  return tokens
}

export function ScrollScrubText({
  text,
  keywords = [],
  className = '',
}: ScrollScrubTextProps) {
  const ref = useRef<HTMLParagraphElement>(null)
  const tokens = tokenize(text, keywords)
  const total = Math.max(tokens.length, 1)
  const speed = 1 / 0.38
  useScrollProgress(ref, { start: 0.85, end: 0.45 })

  return (
    <p ref={ref} className={`scroll-scrub ${className}`}>
      {tokens.map((token, index) => {
        const style = {
          '--start': ((index / total) * 0.62).toFixed(4),
          '--speed': speed,
        } as CSSProperties
        return (
          <span key={`${token.text}-${index}`}>
            <span
              className={token.keyword ? 'scrub-keyword' : 'scrub-unit'}
              style={style}
            >
              {token.text}
            </span>
            {index < tokens.length - 1 ? ' ' : null}
          </span>
        )
      })}
    </p>
  )
}
