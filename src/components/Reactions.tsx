import { MessageCircle, SendHorizontal, SmilePlus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Strings } from '../i18n'
import { MAX_SAID, REACTIONS, type Player, type Reaction, type Room, type Said } from '../lib/lobby'
import { Avatar } from './Avatar'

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
  id: string
  name: string
  kind?: Reaction['kind']
  text?: string
}

/** What the players send shows up for a few seconds, over every screen of a room. */
export function ReactionBubbles({ t, players, you, chat = false }: { t: Strings; players: Player[]; you: string; chat?: boolean }) {
  /** The last reaction seen from each player. Those from before this page was opened are old news. */
  const seen = useRef<Map<string, number> | null>(null)
  /** The same for the chat, which is shown here only when it isn't on the screen. */
  const read = useRef(new Map<string, number>())
  const timers = useRef<number[]>([])
  const [bubbles, setBubbles] = useState<Bubble[]>([])

  useEffect(() => {
    const first = seen.current === null
    const known = (seen.current ??= new Map())
    const fresh: Bubble[] = []
    for (const { id, name, reaction, said } of players) {
      const line = said?.at(-1)
      if (line && read.current.get(id) !== line.n) {
        read.current.set(id, line.n)
        if (!first && chat && id !== you) fresh.push({ key: `${id} s${line.n}`, id, name, text: line.text })
      }
      if (!reaction || known.get(id) === reaction.n) continue
      known.set(id, reaction.n)
      if (!first) fresh.push({ key: `${id} ${reaction.n}`, id, name, kind: reaction.kind })
    }
    if (!fresh.length) return
    setBubbles((old) => [...old, ...fresh].slice(-4))
    const gone = new Set(fresh.map(({ key }) => key))
    timers.current.push(window.setTimeout(() => setBubbles((old) => old.filter(({ key }) => !gone.has(key))), SHOWN_MS))
  }, [players, chat, you])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  return (
    <div className="bubbles" role="status">
      {bubbles.map(({ key, id, name, kind, text }) => (
        <p key={key} className={text ? 'said' : undefined}>
          {kind ? (
            <span className="emoji" role="img" aria-label={t.reactions[kind]}>
              {EMOJI[kind]}
            </span>
          ) : (
            <Avatar id={id} name={name} />
          )}
          <b>{name}</b>
          {text && <q>{text}</q>}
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

interface Line extends Said {
  id: string
  name: string
  me: boolean
}

/** Everything the players in the room have written, the oldest first. */
function linesOf(room: Room): Line[] {
  return room.players
    .flatMap(({ id, name, said = [] }) => said.map((line) => ({ ...line, id, name, me: id === room.you })))
    .sort((a, b) => a.at - b.at || a.n - b.n)
}

/** The chat of a room, between the games. During a game new messages come as bubbles. */
export function Chat({ t, room, onSay, onReact }: { t: Strings; room: Room; onSay: (text: string) => void; onReact: BarProps['onReact'] }) {
  const [text, setText] = useState('')
  const list = useRef<HTMLOListElement>(null)
  const lines = linesOf(room)
  const newest = lines.at(-1)
  // The newest message stays in view, as long as the player hasn't scrolled up to read older ones.
  useEffect(() => {
    const box = list.current
    if (box && box.scrollHeight - box.scrollTop - box.clientHeight < 80) box.scrollTop = box.scrollHeight
  }, [newest?.at, newest?.id])
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [])

  return (
    <section className="chat" aria-label={t.chat.title}>
      <div className="chat-top">
        <h2>
          <MessageCircle />
          {t.chat.title}
        </h2>
        <ReactionBar t={t} onReact={onReact} />
      </div>
      <ol ref={list} className="chat-lines" aria-live="polite">
        {lines.length === 0 && <li className="chat-empty">{t.chat.empty}</li>}
        {lines.map(({ id, name, text, n, me }) => (
          <li key={`${id} ${n}`} className={me ? 'me' : undefined}>
            {!me && <Avatar id={id} name={name} />}
            <p>
              {!me && <b>{name}</b>}
              {text}
            </p>
          </li>
        ))}
      </ol>
      <form
        className="chat-form"
        onSubmit={(event) => {
          event.preventDefault()
          if (!text.trim()) return
          onSay(text)
          setText('')
        }}
      >
        <input
          type="text"
          value={text}
          maxLength={MAX_SAID}
          onChange={(event) => setText(event.target.value)}
          placeholder={t.chat.placeholder}
          aria-label={t.chat.placeholder}
          enterKeyHint="send"
          autoComplete="off"
        />
        <button type="submit" className="px" aria-label={t.chat.send} title={t.chat.send} disabled={!text.trim()}>
          <SendHorizontal />
        </button>
      </form>
    </section>
  )
}
