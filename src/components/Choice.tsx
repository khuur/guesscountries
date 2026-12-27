import type { ReactNode } from 'react'

interface Props<T> {
  label: string
  /** For many options that don't fit in one row. */
  wrap?: boolean
  value: T
  options: readonly { value: T; label: string; icon?: ReactNode }[]
  /** Without it the buttons are disabled and only show what is chosen. */
  onChange?: (value: T) => void
}

/** Buttons where exactly one is chosen. */
export function Choice<T extends string | number>({ label, wrap, value, options, onChange }: Props<T>) {
  return (
    <div className="field">
      <h2>{label}</h2>
      <div className={wrap ? 'chips' : 'segments'} role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            disabled={!onChange}
            onClick={() => onChange?.(option.value)}
          >
            {option.icon}
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
