import { Check } from 'lucide-react'

/** What is chosen has a tick, so it doesn't depend on telling colours apart. */
export function Tick({ on }: { on: boolean }) {
  return on ? <Check className="tick" strokeWidth={2.5} /> : null
}
