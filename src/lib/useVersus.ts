import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch } from 'react'
import { send } from './api'
import { newDeck } from './deck'
import { restored, type Action, type Boost, type Game } from './game'
import {
  MAX_SAID,
  normalizeCode,
  type LobbyError,
  type LobbyRequest,
  type Player,
  type Progress,
  type Reaction,
  type Room,
  type RoomOptions,
  type Team,
} from './lobby'
import { isSetup, isTogether, limitsOf, type Setup } from './setup'
import { keepLeavers, standingsOf, type Standing } from './standings'
import { loadVersus, saveVersus } from './storage'

const POLL_MS = 1_500
/** While the server says when the next question starts. */
const TOGETHER_POLL_MS = 1_000
/** To see the answer before the result covers it. */
const OUT_MS = 2_000
const BUSY_POLL_MS = 2_500
const HIDDEN_POLL_MS = 5_000
/** A forgotten tab stops calling the server after this long, and goes on at the first touch. */
const IDLE_MS = 20 * 60_000

export type VersusError = LobbyError | 'network'

interface Session {
  code: string
  token: string
}

export interface SavedVersus {
  session: Session
  round: number
  game: Game | null
}

export interface Versus {
  room: Room | null
  /** Everybody playing the current round, the best first. */
  standings: Standing[]
  /** Whether this player chooses and starts the games. */
  leading: boolean
  active: boolean
  /** When the next round starts, in performance.now() time. Null when none is about to. */
  startsAt: number | null
  /** Why the game doesn't go on by itself: the others are still answering, or the next question starts for all at once. */
  hold: 'others' | 'next' | null
  /** Who was first in a buzzer round, for the question on the screen. Null when nobody was. */
  first: string | null
  offline: boolean
  busy: boolean
  error: VersusError | null
  clearError: () => void
  /** Resolves to null when it worked. */
  create: (code: string, name: string, setup: Setup, options: RoomOptions) => Promise<VersusError | null>
  join: (code: string, name: string) => Promise<VersusError | null>
  /** Shows everybody what will be played next. */
  choose: (setup: Setup) => void
  /** Makes the room private or open, for the leader. */
  setOptions: (options: RoomOptions) => void
  start: () => void
  /** Whether this player has said they are ready for the next game. */
  ready: boolean
  setReady: (ready: boolean) => void
  /** Moves a player to a team. Everybody may move themselves, the leader also the others. */
  setTeam: (player: string, team: Team) => void
  react: (kind: Reaction['kind']) => void
  /** Writes in the chat of the room. */
  say: (text: string) => void
  /** Only for the leader: */
  setBoost: (player: string, boost: Boost | null) => void
  handOver: (player: string) => void
  remove: (player: string) => void
  begin: () => void
  leave: () => void
}

export function restoreVersus(): SavedVersus | null {
  const saved = loadVersus<SavedVersus>()
  if (!saved?.session?.token) return null
  // A game saved by an older version of the page can't go on, but the lobby can.
  return { ...saved, game: saved.game && isSetup(saved.game.setup) ? restored(saved.game) : null }
}

export function useVersus(saved: SavedVersus | null, game: Game | null, dispatch: Dispatch<Action>): Versus {
  const [session, setSession] = useState<Session | null>(saved?.session ?? null)
  const [room, setRoom] = useState<Room | null>(null)
  const [leavers, setLeavers] = useState<Player[]>([])
  /** What the leader has just chosen, until the server confirms it. */
  const [choice, setChoice] = useState<Setup | null>(null)
  /** What the leader has just decided about the room, until the server answers. */
  const [options, setOptions] = useState<RoomOptions | null>(null)
  /** The round after which this player is ready for the next one. Undefined until they press the button. */
  const [readyAfter, setReadyAfter] = useState<number | null>()
  /** What this player sent last. */
  const [reaction, setReaction] = useState<Reaction | null>(null)
  /** The message this player is sending, until the room has it. */
  const [saying, setSaying] = useState<{ n: number; text: string } | null>(null)
  /** The round the local game belongs to. */
  const [round, setRound] = useState(saved?.round ?? 0)
  const [pending, setPending] = useState<{ round: number; at: number } | null>(null)
  const [offline, setOffline] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<VersusError | null>(null)

  const mine = game?.setup.rules === 'versus' ? game : null
  const progress: Progress | null = mine && {
    round,
    results: mine.results.map((r) => r.correct),
    points: mine.results.map((r) => r.points),
    // Missing in a game that was saved by an older version.
    tries: mine.results.map((r) => r.tries ?? 0),
    hints: mine.results.map((r) => r.hints ?? []),
    score: mine.score,
  }
  const latest = useRef(progress)
  latest.current = progress
  const latestReady = useRef(readyAfter)
  latestReady.current = readyAfter
  const latestReaction = useRef(reaction)
  latestReaction.current = reaction
  const latestSaying = useRef(saying)
  latestSaying.current = saying
  const latestSession = useRef(session)
  latestSession.current = session
  /** When the question everybody is at starts, in performance.now() time. */
  const opens = useRef({ key: '', at: 0 })
  const newest = useRef<{ round: number; room: Room | null }>({ round: saved?.round ?? 0, room: null })

  const accept = useCallback((next: Room, joining = false) => {
    const old = newest.current
    // An answer that was sent before a new round started can arrive after it.
    if (next.round < old.round) return
    if (next.round > old.round && !joining) setPending({ round: next.round, at: performance.now() + next.startsIn })
    setLeavers((left) => keepLeavers([...left, ...(old.room?.players ?? [])], old.room?.round ?? -1, next))
    newest.current = { round: next.round, room: next }
    const key = `${next.code} ${next.round} ${next.live?.index}`
    // The first answer about it was the quickest after the server's decision, so the later ones don't move the start.
    if (next.live && opens.current.key !== key) opens.current = { key, at: performance.now() + next.live.opensIn }
    setRoom(next)
    // Sent: no need to send it again.
    const sent = latestSaying.current
    if (sent && next.players.find(({ id }) => id === next.you)?.said?.some(({ n }) => n >= sent.n)) setSaying(null)
  }, [])

  const close = useCallback(
    (reason: VersusError | null) => {
      setSession(null)
      setRoom(null)
      setLeavers([])
      setChoice(null)
      setReadyAfter(undefined)
      setReaction(null)
      setSaying(null)
      setRound(0)
      setPending(null)
      setOffline(false)
      setError(reason)
      newest.current = { round: 0, room: null }
      dispatch({ type: 'quit' })
    },
    [dispatch],
  )

  const people = room?.players.length ?? 0
  const lastActivity = useRef(0)
  useEffect(() => {
    lastActivity.current = Date.now()
  }, [session, room?.round, people])

  useEffect(() => {
    if (!session) return
    let stopped = false
    let running = false
    let timer = 0
    let failures = 0
    async function poll() {
      if (running) return
      if (Date.now() - lastActivity.current > IDLE_MS) return
      running = true
      const reply = await send(session!.code, { action: 'sync', token: session!.token, progress: latest.current, ready: latestReady.current, reaction: latestReaction.current, say: latestSaying.current })
      running = false
      if (stopped) return
      if ('room' in reply) {
        failures = 0
        setOffline(false)
        accept(reply.room)
      } else if (reply.error === 'network') {
        failures++
        setOffline(failures >= 2)
      } else {
        return close(reply.error)
      }
      const { room: now } = newest.current
      const together = now?.live && isTogether(now.setup)
      const crowded = (newest.current.room?.players.length ?? 0) > 4
      clearTimeout(timer)
      timer = window.setTimeout(poll, document.hidden ? HIDDEN_POLL_MS : together && !crowded ? TOGETHER_POLL_MS : crowded && !together ? BUSY_POLL_MS : POLL_MS)
    }
    /** Back from another app or from a long break: catch up at once instead of at the next poll. */
    function wake() {
      if (document.hidden) return
      const slept = Date.now() - lastActivity.current > IDLE_MS
      lastActivity.current = Date.now()
      if (slept) void poll()
    }
    function show() {
      if (document.hidden) return
      wake()
      clearTimeout(timer)
      void poll()
    }
    void poll()
    document.addEventListener('visibilitychange', show)
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)
    return () => {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', show)
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
    }
  }, [session, accept, close])

  // Saved after each question, not on every tick of the clock.
  const position = mine && `${mine.id} ${mine.index} ${mine.phase}`
  useEffect(() => {
    saveVersus(session && { session, round, game: mine })
  }, [session, round, position])

  // In games where the server decides something, it hears about every answer at once.
  const current = mine && room && room.round === round && mine.phase !== 'over' ? mine : null
  const answered = current && room?.live ? current.results.length : 0
  useEffect(() => {
    if (!answered || !session) return
    void act({ action: 'sync', token: session.token, progress: latest.current })
  }, [answered])

  const live = (current && room?.live) || null
  const together = room !== null && isTogether(room.setup)
  const buzzer = room !== null && limitsOf(room.setup).style === 'buzzer'
  const at = current?.index ?? 0
  const phase = current?.phase
  const over = together && live !== null && live.index > at
  const first = (over && live?.winners[at]) || null
  // The question is over for everybody: somebody was first, or nobody knew it in time.
  useEffect(() => {
    if (over && (phase === 'asking' || (buzzer && first !== room?.you))) dispatch({ type: 'beaten', index: at })
  }, [over, at, phase, first])
  const goal = over ? live.index : null
  useEffect(() => {
    if (goal === null) return
    const id = setTimeout(() => dispatch({ type: 'goto', index: goal }), Math.max(0, opens.current.at - performance.now()))
    return () => clearTimeout(id)
  }, [goal, dispatch])

  // In a knockout the game ends for those who drop out, and for the last one.
  const still = room?.players.filter(({ playing, out }) => playing && out === null) ?? []
  const out = live !== null && live.every > 0 && (still.length < 2 || !still.some(({ id }) => id === room?.you))
  useEffect(() => {
    if (!out) return
    const id = setTimeout(() => dispatch({ type: 'finish' }), OUT_MS)
    return () => clearTimeout(id)
  }, [out, dispatch])

  const waiting = live !== null && live.every > 0 && answered % live.every === 0 && answered / live.every > live.cuts
  const hold = !live || phase !== 'revealed' ? null : together ? (over ? 'next' : 'others') : waiting || out ? 'others' : null

  async function enter(code: string, request: LobbyRequest): Promise<VersusError | null> {
    setBusy(true)
    setError(null)
    const reply = await send(code, request)
    setBusy(false)
    if ('error' in reply) {
      setError(reply.error)
      return reply.error
    }
    dispatch({ type: 'quit' })
    newest.current = { round: 0, room: null }
    setRound(0)
    setLeavers([])
    setChoice(null)
    setReadyAfter(undefined)
    setReaction(null)
    setSaying(null)
    // A game that is already on goes on without the new player, who plays the next one.
    accept(reply.room, true)
    setSession({ code: reply.room.code, token: reply.token })
    return null
  }

  async function act(request: LobbyRequest) {
    if (!session) return
    const reply = await send(session.code, request)
    // The player has left in the meantime, and may already be in another room.
    if (latestSession.current?.token !== session.token) return
    if ('room' in reply) accept(reply.room)
    else if (reply.error === 'network') setOffline(true)
    else close(reply.error)
  }

  const leading = room !== null && room.you === room.leader
  // Several quick changes are sent as one, a moment after the last.
  const token = session?.token
  const choosing = useRef(Promise.resolve())
  useEffect(() => {
    if (!choice || !token) return
    const id = setTimeout(() => {
      // Never two at once: the older one could arrive last.
      choosing.current = choosing.current.then(() => act({ action: 'choose', token, setup: choice }))
    }, 400)
    return () => clearTimeout(id)
  }, [choice, token])

  const standings = useMemo(
    () => (room ? standingsOf(room, leavers, latest.current) : []),
    [room, leavers, position, mine?.score],
  )

  const seated = room?.players.find(({ id }) => id === room.you)
  const ready = readyAfter === undefined ? !!seated?.ready : readyAfter === room?.round

  return {
    room: room && {
      ...room,
      ...options,
      next: (leading && choice) || room.next,
      players: room.players.map((player) => (player === seated ? { ...player, ready } : player)),
    },
    standings,
    leading,
    active: session !== null,
    startsAt: pending?.at ?? null,
    hold,
    first,
    offline,
    busy,
    error,
    clearError: () => setError(null),
    create: (code, name, setup, options) =>
      enter(normalizeCode(code), { action: 'create', name, setup, ...options }),
    join: (code, name) => enter(normalizeCode(code), { action: 'join', name }),
    choose: setChoice,
    setOptions: async (next) => {
      if (!session) return
      setOptions(next)
      await act({ action: 'options', token: session.token, ...next })
      // From here on the page shows what the server knows, so nobody takes a room for private that isn't.
      setOptions(null)
    },
    start: async () => {
      if (!session || !room) return
      const setup = choice ?? room.next
      setBusy(true)
      await act({ action: 'start', token: session.token, round: room.round, setup, deck: newDeck(setup, { players: room.players.length }) })
      setBusy(false)
    },
    ready,
    setReady: (on) => {
      if (!session || !room) return
      const ready = on ? room.round : null
      setReadyAfter(ready)
      void act({ action: 'sync', token: session.token, progress: latest.current, ready })
    },
    setTeam: (player, team) => {
      if (session) void act({ action: 'team', token: session.token, player, team })
    },
    say: (text) => {
      const clean = text.trim()
      if (!session || !clean) return
      const last = Math.max(seated?.said?.at(-1)?.n ?? 0, latestSaying.current?.n ?? 0)
      const next = { n: last + 1, text: clean.slice(0, MAX_SAID) }
      setSaying(next)
      latestSaying.current = next
      void act({ action: 'sync', token: session.token, progress: latest.current, ready: latestReady.current, reaction: latestReaction.current, say: next })
    },
    react: (kind) => {
      if (!session) return
      const next: Reaction = { kind, n: ((seated?.reaction ?? reaction)?.n ?? 0) + 1 }
      if (reaction && next.n <= reaction.n) next.n = reaction.n + 1
      setReaction(next)
      void act({ action: 'sync', token: session.token, progress: latest.current, ready: latestReady.current, reaction: next })
    },
    setBoost: (player, boost) => {
      if (session) void act({ action: 'boost', token: session.token, player, boost })
    },
    handOver: (player) => {
      if (session) void act({ action: 'lead', token: session.token, player })
    },
    remove: (player) => {
      if (session) void act({ action: 'remove', token: session.token, player })
    },
    begin: () => {
      if (!pending || !room) return
      setRound(pending.round)
      setPending(null)
      setChoice(null)
      dispatch({
        type: 'start',
        id: `${room.code}-${pending.round}-${Date.now()}`,
        setup: room.setup,
        deck: room.deck,
        bestKey: null,
        bestBefore: 0,
        boost: seated?.boost ?? null,
      })
    },
    leave: () => {
      if (session) void send(session.code, { action: 'leave', token: session.token })
      close(null)
    },
  }
}
