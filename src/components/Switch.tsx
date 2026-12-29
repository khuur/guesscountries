interface Props {
  label: string
  on: boolean
  onChange: (on: boolean) => void
}

/** A line that is either on or off. */
export function Switch({ label, on, onChange }: Props) {
  return (
    <button type="button" className="switch" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      {label}
      <i aria-hidden="true" />
    </button>
  )
}
