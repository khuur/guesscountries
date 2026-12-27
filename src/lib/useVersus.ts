import { useCallback, useEffect, useRef, useState, type Dispatch } from 'react'
import { COUNTRIES } from '../data/countries'
import { newDeck } from './deck'
import type { Action, Game } from './game'
import {
  normalizeCode,
  type LobbyError,
  type LobbyReply,
  type LobbyRequest,
  type Opponent,
  type Progress,
  type Room,
} from './lobby'
import { isSetup, type Setup } from './setup'
import { loadVersus, saveVersus } from './storage'

const POLL_MS = 1_500
const HIDDEN_POLL_MS = 5_000
/** Leaves a forgotten tab's lobby, so it doesn't keep calling the server. */
const IDLE_MS = 20 * 60_000

export type VersusError = LobbyError | 'network' | 'idle'

interface Session {
  code: string
  token: string
}

export interface SavedVersus {
  session: Session
  round: number
  game: Game | null
}

export interface Rival extends Opponent {
  left: boolean
}

export interface Versus {
  room: Room | null
  rival: Rival | null
  active: boolean
  /** When the next round starts, in performance.now() time. Null when none is about to. */
  startsAt: number | null
  offline: boolean
  busy: boolean
  error: VersusError | null
  clearError: () => void
  create: (code: string, name: string, setup: Setup) => Promise<boolean>
  join: (code: string, name: string) => Promise<boolean>
  start: () => void
  begin: () => void
  leave: () => void
}

const CODES = new Set(COUNTRIES.map((c) => c.code))

export function restoreVersus(): SavedVersus | null {
  const saved = loadVersus<SavedVersus>()
  return saved?.session?.token ? saved : null
}

async function send(code: string, request: LobbyRequest): Promise<LobbyReply | { error: 'network' }> {
  try {
    const response = await fetch(`/api/lobby/${encodeURIComponent(code)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(10_000),
    })
    const reply = (await response.json()) as LobbyReply
    if ('error' in reply) return reply
    // The other player may have a newer version of the page with more countries.
    const { setup, deck } = reply.room
    return isSetup(setup) && deck.every((c) => CODES.has(c)) ? reply : { error: 'invalid' }
  } catch {
    return { error: 'network' }
  }
}

export function useVersus(saved: SavedVersus | null, game: Game | null, dispatch: Dispatch<Action>): Versus {
  const [session, setSession] = useState<Session | null>(saved?.session ?? null)
  const [room, setRoom] = useState<Room | null>(null)
  const [rival, setRival] = useState<Rival | null>(null)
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
    score: mine.score,
  }
  const latest = useRef(progress)
  latest.current = progress
  const newestRound = useRef(saved?.round ?? 0)

  const accept = useCallback((next: Room) => {
    // An answer that was sent before a new round started can arrive after it.
    if (next.round < newestRound.current) return
    if (next.round > newestRound.current) {
      newestRound.current = next.round
      setPending({ round: next.round, at: performance.now() + next.startsIn })
    }
    setRoom(next)
    setRival((old) => (next.opponent ? { ...next.opponent, left: false } : old && { ...old, left: true }))
  }, [])

  const close = useCallback(
    (reason: VersusError | null) => {
      setSession(null)
      setRoom(null)
      setRival(null)
      setRound(0)
      setPending(null)
      setOffline(false)
      setError(reason)
      newestRound.current = 0
      dispatch({ type: 'quit' })
    },
    [dispatch],
  )

  const moves = mine?.results.length ?? 0
  const lastActivity = useRef(0)
  useEffect(() => {
    lastActivity.current = Date.now()
  }, [session, moves, round, rival?.name, rival?.results.length])

  useEffect(() => {
    if (!session) return
    let stopped = false
    let timer = 0
    let failures = 0
    async function poll() {
      if (Date.now() - lastActivity.current > IDLE_MS) {
        void send(session!.code, { action: 'leave', token: session!.token })
        return close('idle')
      }
      const reply = await send(session!.code, { action: 'sync', token: session!.token, progress: latest.current })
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
      timer = window.setTimeout(poll, document.hidden ? HIDDEN_POLL_MS : POLL_MS)
    }
    void poll()
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [session, accept, close])

  // Saved after each question, not on every tick of the clock.
  const position = mine && `${mine.id} ${mine.index} ${mine.phase}`
  useEffect(() => {
    saveVersus(session && { session, round, game: mine })
  }, [session, round, position])

  async function enter(code: string, request: LobbyRequest): Promise<boolean> {
    setBusy(true)
    setError(null)
    const reply = await send(code, request)
    setBusy(false)
    if ('error' in reply) {
      setError(reply.error)
      return false
    }
    dispatch({ type: 'quit' })
    newestRound.current = 0
    setRound(0)
    setRival(null)
    accept(reply.room)
    setSession({ code: reply.room.code, token: reply.token })
    return true
  }

  return {
    room,
    rival,
    active: session !== null,
    startsAt: pending?.at ?? null,
    offline,
    busy,
    error,
    clearError: () => setError(null),
    create: (code, name, setup) => enter(normalizeCode(code), { action: 'create', name, setup }),
    join: (code, name) => enter(normalizeCode(code), { action: 'join', name }),
    start: async () => {
      if (!session || !room) return
      setBusy(true)
      const { round: current, setup } = room
      const reply = await send(session.code, {
        action: 'start',
        token: session.token,
        round: current,
        deck: newDeck(setup),
      })
      setBusy(false)
      if ('room' in reply) accept(reply.room)
      else if (reply.error === 'network') setOffline(true)
      else close(reply.error)
    },
    begin: () => {
      if (!pending || !room) return
      setRound(pending.round)
      setPending(null)
      dispatch({
        type: 'start',
        id: `${room.code}-${pending.round}-${Date.now()}`,
        setup: room.setup,
        deck: room.deck,
        bestKey: null,
        bestBefore: 0,
      })
    },
    leave: () => {
      if (session) void send(session.code, { action: 'leave', token: session.token })
      close(null)
    },
  }
}
