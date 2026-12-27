import {
  MAX_DECK,
  MAX_NAME,
  MAX_PLAYERS,
  MIN_CODE,
  normalizeCode,
  type LobbyError,
  type LobbyReply,
  type LobbyRequest,
  type OpenRoom,
  type Progress,
  type Room,
  type RoomOptions,
} from '../src/lib/lobby'
import type { HintKind } from '../src/lib/game'
import { isSetup, type Setup } from '../src/lib/setup'

/** The part of Netlify Blobs the lobby needs, so tests can use a store in memory. */
export interface Store {
  get(key: string): Promise<{ data: unknown; etag?: string } | null>
  /** Returns false when the condition did not hold and nothing was written. */
  set(key: string, value: unknown, condition?: { onlyIfNew: true } | { onlyIfMatch: string }): Promise<boolean>
  delete(key: string): Promise<void>
  list(): Promise<string[]>
}

interface Lobby {
  next: Setup
  setup: Setup
  round: number
  deck: string[]
  startsAt: number
  createdAt: number
  /** Whether strangers see it in the list of open rooms. */
  listed?: boolean
  /** Missing in rooms opened before this could be turned off. */
  spectators?: boolean
}

/** Each player is stored under their own key, so players never overwrite each other. */
interface Seat {
  token: string
  name: string
  joinedAt: number
  /** The round that was on when the player came in. They play from the next one. */
  since: number
  seen: number
  progress: Progress | null
  /** The round after which the player is ready for the next one. */
  ready?: number | null
}

interface Taken {
  slot: number
  seat: Seat
  etag?: string
}

const COUNTDOWN_MS = 4_000
/** Time to read how to play, before the first game and before a different kind of game. */
const FIRST_COUNTDOWN_MS = 9_000
const HEARTBEAT_MS = 5_000
const AWAY_MS = 20_000
/** After this long the next player may start the games. The leader gets the role back on returning. */
const LEADER_AWAY_MS = 60_000
/** After this long a player is no longer shown, and a new one may take the seat. */
export const GONE_MS = 3 * 60_000
/** Long enough for a break between two games. */
export const ABANDONED_MS = 60 * 60_000

const SLOTS = Array.from({ length: MAX_PLAYERS }, (_, slot) => slot)
const lobbyKey = (code: string) => `${code}/lobby`
const seatKey = (code: string, slot: number) => `${code}/p${slot}`
const idOf = ({ slot, seat }: Taken) => `${slot}-${seat.joinedAt}`

async function load(store: Store, code: string) {
  const [lobby, ...seats] = await Promise.all([
    store.get(lobbyKey(code)),
    ...SLOTS.map((slot) => store.get(seatKey(code, slot))),
  ])
  return {
    lobby: (lobby?.data as Lobby | undefined) ?? null,
    etag: lobby?.etag,
    taken: SLOTS.flatMap((slot): Taken[] => {
      const found = seats[slot]
      return found ? [{ slot, seat: found.data as Seat, etag: found.etag }] : []
    }),
  }
}

type Loaded = Awaited<ReturnType<typeof load>>

function isAbandoned({ lobby, taken }: Loaded, now: number): boolean {
  return now - Math.max(lobby?.createdAt ?? 0, ...taken.map(({ seat }) => seat.seen)) > ABANDONED_MS
}

/** Deletes the lobby last, so nobody can open a new one while old seats are still there. */
async function remove(store: Store, code: string): Promise<void> {
  await Promise.all(SLOTS.map((slot) => store.delete(seatKey(code, slot))))
  await store.delete(lobbyKey(code))
}

const present = (taken: Taken[], now: number) =>
  taken
    .filter(({ seat }) => now - seat.seen <= GONE_MS)
    .sort((a, b) => a.seat.joinedAt - b.seat.joinedAt || a.slot - b.slot)

const leaderOf = (players: Taken[], now: number): Taken =>
  players.find(({ seat }) => now - seat.seen <= LEADER_AWAY_MS) ?? players[0]!

/** Private unless it says otherwise, open for watching unless it says otherwise. */
const optionsOf = ({ listed, spectators }: { listed?: unknown; spectators?: unknown }): RoomOptions => ({
  listed: listed === true,
  spectators: spectators !== false,
})

/** The room as one of its players sees it, or somebody who only watches. */
function roomFor(code: string, me: Taken | null, lobby: Lobby, taken: Taken[], now: number): Room {
  const mine: Taken | null = me && { ...me, seat: { ...me.seat, seen: now } }
  const players = present(mine ? [...taken.filter(({ slot }) => slot !== mine.slot), mine] : taken, now)
  return {
    code,
    players: players.map((player) => {
      const { name, seen, since, progress, ready } = player.seat
      const current = progress?.round === lobby.round ? progress : null
      return {
        id: idOf(player),
        name,
        away: now - seen > AWAY_MS,
        playing: since < lobby.round,
        ready: ready === lobby.round,
        results: current?.results ?? [],
        points: current?.points ?? [],
        tries: current?.tries ?? [],
        hints: current?.hints ?? [],
        // Read by pages that were open before the kinds of hints were sent.
        helped: current?.hints?.map((kinds) => kinds.length > 0) ?? [],
        score: current?.score ?? 0,
      }
    }),
    you: mine ? idOf(mine) : '',
    leader: players.length ? idOf(leaderOf(players, now)) : '',
    next: lobby.next,
    round: lobby.round,
    setup: lobby.setup,
    deck: lobby.deck,
    startsIn: Math.max(0, lobby.startsAt - now),
    ...optionsOf(lobby),
  }
}

const isCount = (value: unknown, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max

function cleanName(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\p{C}/gu, '').trim().slice(0, MAX_NAME) : ''
}

/** The second Ana becomes "Ana 2". */
function freeName(name: string, others: Taken[]): string {
  const used = new Set(others.map(({ seat }) => seat.name.toLowerCase()))
  let free = name
  for (let n = 2; used.has(free.toLowerCase()); n++) free = `${name.slice(0, MAX_NAME - 2)} ${n}`
  return free
}

/** Copied field by field, so nothing else from the request is stored. */
function cleanSetup(value: unknown): Setup | null {
  if (!isSetup(value) || value.rules !== 'versus') return null
  const { quiz, regions, answer, rules, length } = value
  return { quiz, regions, answer, rules, length }
}

function isDeck(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_DECK &&
    value.every((code) => typeof code === 'string' && /^[a-z]{2}$/.test(code)) &&
    new Set(value).size === value.length
  )
}

/** Only the form is checked. The page shows just the kinds it knows. */
function cleanHints(value: unknown): HintKind[] {
  if (!Array.isArray(value)) return []
  return value.filter((kind) => typeof kind === 'string' && /^[a-z]{1,12}$/.test(kind)).slice(0, 8)
}

function cleanProgress(value: Partial<Progress> | null | undefined): Progress | null {
  if (!value || !isCount(value.round, 10_000) || !isCount(value.score, 1_000_000)) return null
  if (!Array.isArray(value.results) || value.results.length > MAX_DECK) return null
  const { round, score, results, points, tries, hints } = value
  const counts = (list: unknown, max: number) =>
    Array.isArray(list) ? list.slice(0, MAX_DECK).map((n) => (isCount(n, max) ? n : 0)) : []
  return {
    round,
    score,
    results: results.map(Boolean),
    // Older versions of the page don't send these.
    points: counts(points, 10_000),
    tries: counts(tries, 300),
    hints: Array.isArray(hints) ? hints.slice(0, MAX_DECK).map(cleanHints) : [],
  }
}

const fail = (error: LobbyError): LobbyReply => ({ error })

export async function handleLobby(
  store: Store,
  rawCode: string,
  request: LobbyRequest | null,
  now: number,
  newToken: () => string,
): Promise<LobbyReply> {
  const code = normalizeCode(rawCode)
  if (code.length < MIN_CODE || !request) return fail('invalid')

  if (request.action === 'create') {
    const name = cleanName(request.name)
    const setup = cleanSetup(request.setup)
    if (!name || !setup) return fail('invalid')
    const old = await load(store, code)
    if (old.lobby || old.taken.length) {
      if (!isAbandoned(old, now)) return fail('taken')
      await remove(store, code)
    }
    const lobby: Lobby = {
      next: setup,
      setup,
      round: 0,
      deck: [],
      startsAt: 0,
      createdAt: now,
      ...optionsOf(request),
    }
    if (!(await store.set(lobbyKey(code), lobby, { onlyIfNew: true }))) return fail('taken')
    const seat: Seat = { token: newToken(), name, joinedAt: now, since: 0, seen: now, progress: null }
    await store.set(seatKey(code, 0), seat)
    return { token: seat.token, room: roomFor(code, { slot: 0, seat }, lobby, [], now) }
  }

  const loaded = await load(store, code)
  const { lobby, taken } = loaded

  if (request.action === 'join') {
    const name = cleanName(request.name)
    if (!name) return fail('invalid')
    if (!lobby || !taken.length || isAbandoned(loaded, now)) return fail('missing')
    const here = present(taken, now)
    const seat: Seat = {
      token: newToken(),
      name: freeName(name, here),
      joinedAt: now,
      since: lobby.round,
      seen: now,
      progress: null,
    }
    for (const slot of SLOTS) {
      if (here.some((player) => player.slot === slot)) continue
      const gone = taken.find((player) => player.slot === slot)
      // Only one of two people joining at the same moment gets a seat. The other tries the next one.
      const condition = gone?.etag ? { onlyIfMatch: gone.etag } : ({ onlyIfNew: true } as const)
      if (await store.set(seatKey(code, slot), seat, condition)) {
        return { token: seat.token, room: roomFor(code, { slot, seat }, lobby, taken, now) }
      }
    }
    return fail('full')
  }

  if (request.action === 'watch') {
    if (!lobby || !present(taken, now).length) return fail('missing')
    if (!optionsOf(lobby).spectators) return fail('unwatched')
    return { token: '', room: roomFor(code, null, lobby, taken, now) }
  }

  if (typeof request.token !== 'string' || !request.token) return fail('invalid')
  const { token } = request
  const me = taken.find(({ seat }) => seat.token === token)
  if (!lobby || !me) return fail('closed')

  const others = present(taken, now).filter((player) => player !== me)
  const isLeader = () => roomFor(code, me, lobby, taken, now).leader === idOf(me)
  const reply = (current: Lobby, mine = me): LobbyReply => ({ token, room: roomFor(code, mine, current, taken, now) })
  /** If the lobby changed in the meantime, the earlier change stays and is what the player gets back. */
  async function change(next: Lobby): Promise<LobbyReply> {
    if (loaded.etag && (await store.set(lobbyKey(code), next, { onlyIfMatch: loaded.etag }))) return reply(next)
    const current = (await store.get(lobbyKey(code)))?.data as Lobby | undefined
    return current ? reply(current) : fail('closed')
  }

  switch (request.action) {
    case 'sync': {
      const progress = cleanProgress(request.progress) ?? me.seat.progress
      const { ready = me.seat.ready ?? null } = request
      if (ready !== null && !isCount(ready, 10_000)) return fail('invalid')
      const changed =
        ready !== (me.seat.ready ?? null) || JSON.stringify(progress) !== JSON.stringify(me.seat.progress)
      const seat: Seat = { ...me.seat, progress, ready, seen: now }
      if (changed || now - me.seat.seen > HEARTBEAT_MS) await store.set(seatKey(code, me.slot), seat)
      return reply(lobby, { ...me, seat })
    }
    case 'choose': {
      const setup = cleanSetup(request.setup)
      if (!setup) return fail('invalid')
      return isLeader() ? change({ ...lobby, next: setup }) : reply(lobby)
    }
    case 'options':
      return isLeader() ? change({ ...lobby, ...optionsOf(request) }) : reply(lobby)
    case 'start': {
      const setup = cleanSetup(request.setup)
      if (!setup || !isDeck(request.deck)) return fail('invalid')
      if (!others.length || request.round !== lobby.round || !isLeader()) return reply(lobby)
      const familiar = lobby.round > 0 && setup.quiz === lobby.setup.quiz && setup.answer === lobby.setup.answer
      return change({
        ...lobby,
        next: setup,
        setup,
        round: lobby.round + 1,
        deck: request.deck,
        startsAt: now + (familiar ? COUNTDOWN_MS : FIRST_COUNTDOWN_MS),
      })
    }
    case 'leave':
      if (others.length) await store.delete(seatKey(code, me.slot))
      else await remove(store, code)
      return fail('closed')
    default:
      return fail('invalid')
  }
}

const MAX_LISTED = 30

/** The rooms somebody is in right now, the newest first. */
export async function openRooms(store: Store, now: number): Promise<OpenRoom[]> {
  const codes = (await store.list()).filter((key) => key.endsWith('/lobby')).map((key) => key.slice(0, -'/lobby'.length))
  const found = await Promise.all(
    codes.map(async (code) => {
      const lobby = (await store.get(lobbyKey(code)))?.data as Lobby | undefined
      if (!lobby?.listed) return null
      const { taken } = await load(store, code)
      const room = roomFor(code, null, lobby, taken, now)
      if (!room.players.some(({ away }) => !away)) return null
      const playing = room.players.filter((player) => player.playing && !player.away)
      const on = playing.some(({ results }) => results.length < room.deck.length)
      const open: OpenRoom = {
        code,
        leader: room.players.find(({ id }) => id === room.leader)!.name,
        players: room.players.length,
        setup: on ? room.setup : room.next,
        question: on ? Math.min(room.deck.length, 1 + Math.max(...playing.map(({ results }) => results.length))) : null,
        length: room.deck.length,
        spectators: room.spectators,
      }
      return { open, createdAt: lobby.createdAt }
    }),
  )
  return found
    .filter((room) => room !== null)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_LISTED)
    .map(({ open }) => open)
}

/** Deletes lobbies nobody is in any more, together with the players' names. */
export async function cleanUp(store: Store, now: number): Promise<number> {
  const keys = await store.list()
  const codes = new Set(keys.map((key) => key.slice(0, key.lastIndexOf('/'))))
  let removed = 0
  for (const code of codes) {
    if (!isAbandoned(await load(store, code), now)) continue
    // By the listed keys, so seats stored by an older version go as well.
    await Promise.all(keys.filter((key) => key.startsWith(`${code}/`)).map((key) => store.delete(key)))
    removed++
  }
  return removed
}
