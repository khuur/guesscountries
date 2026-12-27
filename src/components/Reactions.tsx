import { SmilePlus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Strings } from '../i18n'
import { REACTIONS, type Player, type Reaction } from '../lib/lobby'

const EMOJI: Record<Reaction['kind'], string> = { clap: '👏', laugh: '😂', wow: '😱' }
const SHOWN_MS = 4_000
/** Quick taps count as one. */
const PAUSE_MS = 700

interface BarProps {
  t: Strings
  onReact: (kind: Reaction['kind']) => void
}

export function ReactionBar({ t, onReact }: BarProps) {
  const last = useRef(-Infinity)
  return (
    <div className="reaction-bar" role="group" aria-label={t.react}>
      {REACTIONS.map((kind) => (
        <button
          key={kind}
          type="button"
          aria-label={t.reactions[kind]}
          title={t.reactions[kind]}
          // Keeps the phone keyboard open.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            if (performance.now() - last.current < PAUSE_MS) return
            last.current = performance.now()
            onReact(kind)
          }}
        >
          {EMOJI[kind]}
        </button>
      ))}
    </div>
  )
}

interface Bubble {
  key: string
  name: string
  kind: Reaction['kind']
}

/** What the players send shows up for a few seconds, over every screen of a room. */
export function ReactionBubbles({ t, players }: { t: Strings; players: Player[] }) {
  /** The last reaction seen from each player. Those from before this page was opened are old news. */
  const seen = useRef<Map<string, number> | null>(null)
  const timers = useRef<number[]>([])
  const [bubbles, setBubbles] = useState<Bubble[]>([])

  useEffect(() => {
    const first = seen.current === null
    const known = (seen.current ??= new Map())
    const fresh: Bubble[] = []
    for (const { id, name, reaction } of players) {
      if (!reaction || known.get(id) === reaction.n) continue
      known.set(id, reaction.n)
      if (!first) fresh.push({ key: `${id} ${reaction.n}`, name, kind: reaction.kind })
    }
    if (!fresh.length) return
    setBubbles((old) => [...old, ...fresh].slice(-4))
    const gone = new Set(fresh.map(({ key }) => key))
    timers.current.push(window.setTimeout(() => setBubbles((old) => old.filter(({ key }) => !gone.has(key))), SHOWN_MS))
  }, [players])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  return (
    <div className="bubbles" role="status">
      {bubbles.map(({ key, name, kind }) => (
        <p key={key}>
          <span role="img" aria-label={t.reactions[kind]}>
            {EMOJI[kind]}
          </span>{' '}
          {name}
        </p>
      ))}
    </div>
  )
}

/** During the game the reactions hide behind one button. */
export function ReactionMenu({ t, onReact }: BarProps) {
  const [open, setOpen] = useState(false)
  return (
    <div className="reaction-menu">
      <button
        type="button"
        className="ghost"
        aria-label={t.react}
        title={t.react}
        aria-expanded={open}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen(!open)}
      >
        <SmilePlus />
      </button>
      {open && (
        <ReactionBar
          t={t}
          onReact={(kind) => {
            setOpen(false)
            onReact(kind)
          }}
        />
      )}
    </div>
  )
}
