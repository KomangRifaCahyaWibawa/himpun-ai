export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'danger'
  | 'danger-solid'

const baseClassName =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60'

const variantClassNames: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-dark active:bg-brand-dark',
  secondary:
    'border border-line bg-surface text-ink hover:border-brand-accent/40 hover:bg-canvas active:bg-brand-light',
  ghost: 'text-ink hover:bg-brand-light/70 hover:text-brand-dark',
  danger:
    'border border-danger/30 bg-surface text-danger hover:bg-red-50 active:bg-red-100',
  'danger-solid': 'bg-danger text-white hover:bg-red-700 active:bg-red-800',
}

export function buttonClassName(
  variant: ButtonVariant = 'primary',
  className = '',
): string {
  return [baseClassName, variantClassNames[variant], className]
    .filter(Boolean)
    .join(' ')
}
