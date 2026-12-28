import type { ReactNode } from 'react'
import { Fold } from './Fold'
import { Tick } from './Tick'

interface Props<T> {
  label: string
  /** For many options that don't fit in one row. */
  wrap?: boolean
  value: T
  options: readonly { value: T; label: string; icon?: ReactNode }[]
  /** On phones only the chosen one is seen until the player wants to change it. */
  folded?: boolean
  /** Without it the buttons are disabled and only show what is chosen. */
  onChange?: (value: T) => void
}

/** Buttons where exactly one is chosen. */
export function Choice<T extends string | number>({ label, wrap, value, options, folded, onChange }: Props<T>) {
  const buttons = (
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
            {/* The tick takes the place of the icon, so the button stays as wide as it was. */}
            {option.value === value ? <Tick on /> : option.icon}
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
  if (!folded) return buttons
  return (
    <Fold phoneOnly label={label} value={options.find((option) => option.value === value)?.label}>
      {buttons}
    </Fold>
  )
}
