interface Props<T> {
  label: string
  /** For many options that don't fit in one row. */
  wrap?: boolean
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
}

/** A row of buttons where exactly one is chosen. */
export function Choice<T extends string | number>({ label, wrap, value, options, onChange }: Props<T>) {
  return (
    <div className="choice">
      <span>{label}</span>
      <div className={wrap ? 'regions' : undefined} role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}
