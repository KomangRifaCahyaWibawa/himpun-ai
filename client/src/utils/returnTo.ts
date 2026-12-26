function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code <= 0x1f || code === 0x7f) return true
  }
  return false
}

function isAuthPath(pathname: string): boolean {
  return pathname === '/login' || pathname === '/register'
}

export function sanitizeReturnTo(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed.startsWith('/')) return null
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return null
  if (hasControlCharacter(trimmed)) return null
  try {
    const parsed = new URL(trimmed, 'http://internal.local')
    if (parsed.origin !== 'http://internal.local') return null
    if (isAuthPath(parsed.pathname)) return null
  } catch {
    return null
  }
  return trimmed
}

export function withReturnTo(path: string, returnTo: string | null | undefined): string {
  const safe = sanitizeReturnTo(returnTo)
  if (!safe) return path
  const separator = path.includes('?') ? '&' : '?'
  return `${path}${separator}returnTo=${encodeURIComponent(safe)}`
}
