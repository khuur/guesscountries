import { ChevronDown } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'

interface Props {
  label: string
  /** What is chosen, or how much there is inside. Seen also when it is closed. */
  value: ReactNode
  /** On a computer there is room for all choices, so only phones fold them. */
  phoneOnly?: boolean
  open?: boolean
  children: ReactNode
}

/** A line that opens like a drawer. */
export function Fold({ label, value, phoneOnly = false, open: first = false, children }: Props) {
  const [open, setOpen] = useState(first)
  const id = useId()
  return (
    <div className={['fold', phoneOnly && 'phone-only', open && 'open'].filter(Boolean).join(' ')}>
      <button type="button" className="fold-line" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <b>{label}</b>
        <span>{value}</span>
        <ChevronDown />
      </button>
      <div className="fold-inside" id={id}>
        {children}
      </div>
    </div>
  )
}
