import { ChevronDown, CircleAlert } from 'lucide-react'
import type {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'

interface FieldShellProps {
  id: string
  label: string
  hint?: string
  error?: string
  required?: boolean
}

function describedBy(
  id: string,
  hint?: string,
  error?: string,
): string | undefined {
  const ids = [
    hint ? `${id}-hint` : null,
    error ? `${id}-error` : null,
  ].filter(Boolean)
  return ids.length ? ids.join(' ') : undefined
}

function controlClassName(error?: string): string {
  return [
    'block w-full rounded-lg border bg-surface px-3.5 text-base text-ink placeholder:text-muted/70 transition-colors focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/35 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted',
    error
      ? 'border-danger'
      : 'border-line hover:border-brand-accent/50',
  ].join(' ')
}

function FieldLabel({
  id,
  label,
  required,
}: Pick<FieldShellProps, 'id' | 'label' | 'required'>) {
  return (
    <label htmlFor={id} className="block text-sm font-semibold text-ink">
      {label}
      {required && (
        <>
          <span className="ml-0.5 text-danger" aria-hidden="true">
            *
          </span>
          <span className="sr-only"> (wajib)</span>
        </>
      )}
    </label>
  )
}

function FieldHint({
  id,
  hint,
}: Pick<FieldShellProps, 'id' | 'hint'>) {
  if (!hint) return null
  return (
    <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
      {hint}
    </p>
  )
}

function FieldError({
  id,
  error,
}: Pick<FieldShellProps, 'id' | 'error'>) {
  if (!error) return null
  return (
    <p
      id={`${id}-error`}
      className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-danger"
    >
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{error}</span>
    </p>
  )
}

interface TextFieldProps
  extends FieldShellProps,
    Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {}

export function TextField({
  id,
  label,
  hint,
  error,
  required,
  className = '',
  ...props
}: TextFieldProps) {
  return (
    <div>
      <FieldLabel id={id} label={label} required={required} />
      <FieldHint id={id} hint={hint} />
      <input
        {...props}
        id={id}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`mt-1.5 min-h-11 ${controlClassName(error)} ${className}`}
      />
      <FieldError id={id} error={error} />
    </div>
  )
}

interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

interface SelectFieldProps
  extends FieldShellProps,
    Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'children'> {
  options: SelectOption[]
  placeholder?: string
}

export function SelectField({
  id,
  label,
  hint,
  error,
  required,
  options,
  placeholder,
  className = '',
  ...props
}: SelectFieldProps) {
  return (
    <div>
      <FieldLabel id={id} label={label} required={required} />
      <FieldHint id={id} hint={hint} />
      <div className="relative mt-1.5">
        <select
          {...props}
          id={id}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          className={`min-h-11 appearance-none pr-10 ${controlClassName(error)} ${className}`}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
      </div>
      <FieldError id={id} error={error} />
    </div>
  )
}

interface TextareaFieldProps
  extends FieldShellProps,
    Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {}

export function TextareaField({
  id,
  label,
  hint,
  error,
  required,
  className = '',
  rows = 4,
  ...props
}: TextareaFieldProps) {
  return (
    <div>
      <FieldLabel id={id} label={label} required={required} />
      <FieldHint id={id} hint={hint} />
      <textarea
        {...props}
        id={id}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={`mt-1.5 min-h-24 resize-y py-2.5 ${controlClassName(error)} ${className}`}
      />
      <FieldError id={id} error={error} />
    </div>
  )
}
