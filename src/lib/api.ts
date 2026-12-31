import { useEffect, useRef, useState } from 'react'
import { isKnown } from '../data/countries'
import type { LobbyError, LobbyReply, LobbyRequest, OpenRoom, Room } from './lobby'
import { isSetup } from './setup'

const ROOMS_MS = 4_000
const WATCH_MS = 1_500
/** Nobody looks at a page this long without touching it. */
const IDLE_MS = 15 * 60_000

export interface BoardRow {
  name: string
  score: number
  right: number
  you: boolean
}
export type BoardReply = { rows: BoardRow[]; rank: number | null; total: number }

/** The daily board: read it, or write a name and the day's result on it. Null when it can't be reached. */
export async function dailyBoard(
  request: { action: 'list'; day: string; id: string } | { action: 'submit'; day: string; id: string; name: string; score: number; right: number },
): Promise<BoardReply | null> {
  try {
    const response = await fetch('/api/daily', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(10_000),
    })
    const reply = (await response.json()) as BoardReply | { error: string }
    return 'rows' in reply && Array.isArray(reply.rows) ? reply : null
  } catch {
    return null
  }
}

export async function send(code: string, request: LobbyRequest): Promise<LobbyReply | { error: 'network' }> {
  try {
    const response = await fetch(`/api/lobby/${encodeURIComponent(code)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(10_000),
      // A player who closes the page while leaving should still leave.
      keepalive: request.action === 'leave',
    })
    const reply = (await response.json()) as LobbyReply
    if ('error' in reply) return reply
    // The other players may have a newer version of the page with more countries.
    const { setup, next, deck } = reply.room
    return isSetup(setup) && isSetup(next) && deck.every(isKnown) ? reply : { error: 'invalid' }
  } catch {
    return { error: 'network' }
  }
}

/** Calls `load` again and again while the page is visible and in use. Stops when it returns false. "Alive" counts as use. */
function usePolling(load: () => Promise<boolean | 'alive'>, every: number, key: string) {
  const newest = useRef(load)
  newest.current = load
  useEffect(() => {
    let stopped = false
    let busy = false
    let timer = 0
    let touched = Date.now()
    async function poll() {
      clearTimeout(timer)
      if (busy || stopped || document.hidden || Date.now() - touched > IDLE_MS) return
      busy = true
      const more = await newest.current()
      busy = false
      if (more === 'alive') touched = Date.now()
      if (more && !stopped) timer = window.setTimeout(poll, every)
      else stopped = true
    }
    function wake() {
      const slept = Date.now() - touched > IDLE_MS
      touched = Date.now()
      if (slept) void poll()
    }
    void poll()
    document.addEventListener('visibilitychange', poll)
    window.addEventListener('pointerdown', wake)
    return () => {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', poll)
      window.removeEventListener('pointerdown', wake)
    }
  }, [every, key])
}

/** The rooms that are open right now. Null until the first answer. */
export function useRooms(): { rooms: OpenRoom[] | null; offline: boolean } {
  const [rooms, setRooms] = useState<OpenRoom[] | null>(null)
  const [offline, setOffline] = useState(false)
  usePolling(
    async () => {
      try {
        const response = await fetch('/api/rooms', { signal: AbortSignal.timeout(10_000) })
        const list = (await response.json()) as OpenRoom[]
        setRooms(list.filter(({ setup }) => isSetup(setup)))
        setOffline(false)
      } catch {
        setOffline(true)
      }
      return true
    },
    ROOMS_MS,
    'rooms',
  )
  return { rooms, offline }
}

/** A room as somebody sees it who only watches. */
/** Tells this page apart from other pages watching the same room. */
const viewer = Math.random().toString(36).slice(2, 12)

export function useWatch(code: string): { room: Room | null; error: LobbyError | 'network' | null } {
  const [room, setRoom] = useState<Room | null>(null)
  const [error, setError] = useState<LobbyError | 'network' | null>(null)
  const last = useRef('')
  usePolling(
    async () => {
      const reply = await send(code, { action: 'watch', viewer })
      if ('room' in reply) setRoom(reply.room)
      else if (reply.error !== 'network') setRoom(null)
      setError('error' in reply ? reply.error : null)
      if ('error' in reply) return reply.error === 'network'
      // Nobody touches a big screen, but it is in use as long as something happens in the room.
      const { round, players } = reply.room
      const now = JSON.stringify([round, players.map(({ id, ready, results }) => [id, ready, results.length])])
      const changed = now !== last.current
      last.current = now
      return changed ? 'alive' : true
    },
    WATCH_MS,
    code,
  )
  return { room, error }
}
