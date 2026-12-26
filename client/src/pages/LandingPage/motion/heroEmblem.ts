export const HERO_EMBLEM_ROWS = [
  'ab.cd',
  'bc.de',
  'cddef',
  'de.bc',
  'ef.ab',
] as const

export const HERO_EMBLEM_COLORS: Record<
  string,
  { token: string; fallback: string }
> = {
  a: { token: '--color-brand-dark', fallback: '#14532d' },
  b: { token: '--color-brand', fallback: '#166534' },
  c: { token: '--color-brand-accent', fallback: '#059669' },
  d: { token: '--color-pixel-4', fallback: '#34d399' },
  e: { token: '--color-pixel-3', fallback: '#86efac' },
  f: { token: '--color-pixel-2', fallback: '#bbf7d0' },
}

export const HERO_EMBLEM_BASE = {
  tile: { token: '--color-forest', fallback: '#0f291e' },
  sizeEm: 0.74,
}
