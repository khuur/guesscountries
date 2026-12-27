import {
  MAX_DECK,
  MAX_NAME,
  MIN_CODE,
  normalizeCode,
  type LobbyError,
  type LobbyReply,
  type LobbyRequest,
  type Progress,
  type Room,
  type Slot,
} from '../src/lib/lobby'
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
  setup: Setup
  round: number
  deck: string[]
  startsAt: number
  createdAt: number
}

/** Each player is stored under their own key, so the two never overwrite each other. */
interface Player {
  token: string
  name: string
  seen: number
  progress: Progress | null
}

const COUNTDOWN_MS = 4_000
const HEARTBEAT_MS = 5_000
const AWAY_MS = 20_000
/** Long enough for a host to switch to a chat app and send the code. */
export const ABANDONED_MS = 15 * 60_000

const lobbyKey = (code: string) => `${code}/lobby`
const playerKey = (code: string, slot: Slot) => `${code}/${slot}`
const otherSlot = (slot: Slot): Slot => (slot === 'host' ? 'guest' : 'host')

async function read<T>(store: Store, key: string): Promise<T | null> {
  return ((await store.get(key))?.data as T | undefined) ?? null
}

async function load(store: Store, code: string) {
  const [lobby, host, guest] = await Promise.all([
    store.get(lobbyKey(code)),
    read<Player>(store, playerKey(code, 'host')),
    read<Player>(store, playerKey(code, 'guest')),
  ])
  return { lobby: (lobby?.data as Lobby | undefined) ?? null, etag: lobby?.etag, host, guest }
}

type Loaded = Awaited<ReturnType<typeof load>>

function isAbandoned({ lobby, host, guest }: Loaded, now: number): boolean {
  const lastSeen = Math.max(lobby?.createdAt ?? 0, host?.seen ?? 0, guest?.seen ?? 0)
  return now - lastSeen > ABANDONED_MS
}

async function remove(store: Store, code: string): Promise<void> {
  await Promise.all([
    store.delete(playerKey(code, 'host')),
    store.delete(playerKey(code, 'guest')),
    store.delete(lobbyKey(code)),
  ])
}

function roomFor(code: string, slot: Slot, lobby: Lobby, other: Player | null, now: number): Room {
  const progress = other?.progress?.round === lobby.round ? other.progress : null
  return {
    code,
    slot,
    setup: lobby.setup,
    round: lobby.round,
    deck: lobby.deck,
    startsIn: Math.max(0, lobby.startsAt - now),
    opponent: other && {
      name: other.name,
      away: now - other.seen > AWAY_MS,
      results: progress?.results ?? [],
      score: progress?.score ?? 0,
    },
  }
}

const isCount = (value: unknown, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max

function cleanName(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\p{C}/gu, '').trim().slice(0, MAX_NAME) : ''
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

function cleanProgress(value: Partial<Progress> | null | undefined): Progress | null {
  if (!value || !isCount(value.round, 10_000) || !isCount(value.score, 1_000_000)) return null
  if (!Array.isArray(value.results) || value.results.length > MAX_DECK) return null
  return { round: value.round, score: value.score, results: value.results.map(Boolean) }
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
    if (!name || !isSetup(request.setup) || request.setup.rules !== 'versus') return fail('invalid')
    // Copied field by field, so nothing else from the request is stored.
    const { quiz, region, answer, rules, length } = request.setup
    const setup: Setup = { quiz, region, answer, rules, length }
    const old = await load(store, code)
    if (old.lobby || old.host || old.guest) {
      if (!isAbandoned(old, now)) return fail('taken')
      await remove(store, code)
    }
    const lobby: Lobby = { setup, round: 0, deck: [], startsAt: 0, createdAt: now }
    if (!(await store.set(lobbyKey(code), lobby, { onlyIfNew: true }))) return fail('taken')
    const token = newToken()
    const host: Player = { token, name, seen: now, progress: null }
    await store.set(playerKey(code, 'host'), host)
    return { token, room: roomFor(code, 'host', lobby, null, now) }
  }

  const loaded = await load(store, code)
  const { lobby } = loaded

  if (request.action === 'join') {
    const name = cleanName(request.name)
    if (!name) return fail('invalid')
    if (!lobby || !loaded.host || isAbandoned(loaded, now)) return fail('missing')
    const token = newToken()
    const guest: Player = { token, name, seen: now, progress: null }
    // Only one of two people joining at the same moment gets the place.
    if (!(await store.set(playerKey(code, 'guest'), guest, { onlyIfNew: true }))) return fail('full')
    return { token, room: roomFor(code, 'guest', lobby, loaded.host, now) }
  }

  if (typeof request.token !== 'string' || !request.token) return fail('invalid')
  const { token } = request
  const slot = (['host', 'guest'] as const).find((s) => loaded[s]?.token === token)
  if (!lobby || !slot) return fail('closed')
  const me = loaded[slot]!
  const other = loaded[otherSlot(slot)]

  switch (request.action) {
    case 'sync': {
      const progress = cleanProgress(request.progress) ?? me.progress
      const changed = JSON.stringify(progress) !== JSON.stringify(me.progress)
      if (changed || now - me.seen > HEARTBEAT_MS) {
        await store.set(playerKey(code, slot), { ...me, progress, seen: now })
      }
      return { token, room: roomFor(code, slot, lobby, other, now) }
    }
    case 'start': {
      if (!isDeck(request.deck)) return fail('invalid')
      const allowed = other !== null && (lobby.round > 0 || slot === 'host')
      // If both ask for a rematch, the first one wins and the other just gets the new round.
      if (!allowed || request.round !== lobby.round || !loaded.etag) {
        return { token, room: roomFor(code, slot, lobby, other, now) }
      }
      const next: Lobby = { ...lobby, round: lobby.round + 1, deck: request.deck, startsAt: now + COUNTDOWN_MS }
      const written = await store.set(lobbyKey(code), next, { onlyIfMatch: loaded.etag })
      const current = written ? next : await read<Lobby>(store, lobbyKey(code))
      return current ? { token, room: roomFor(code, slot, current, other, now) } : fail('closed')
    }
    case 'leave':
      if (other) await store.delete(playerKey(code, slot))
      else await remove(store, code)
      return fail('closed')
    default:
      return fail('invalid')
  }
}

/** Deletes lobbies nobody is in any more, together with the players' names. */
export async function cleanUp(store: Store, now: number): Promise<number> {
  const codes = new Set((await store.list()).map((key) => key.slice(0, key.lastIndexOf('/'))))
  let removed = 0
  for (const code of codes) {
    if (!isAbandoned(await load(store, code), now)) continue
    await remove(store, code)
    removed++
  }
  return removed
}
