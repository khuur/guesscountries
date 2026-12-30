import {
  MAX_DECK,
  MAX_NAME,
  MAX_PLAYERS,
  MAX_SAID,
  KEPT_SAID,
  MIN_CODE,
  normalizeCode,
  type LobbyError,
  type LobbyReply,
  type LobbyRequest,
  type OpenRoom,
  type Progress,
  type Reaction,
  type Room,
  type Said,
  type RoomOptions,
  type Team,
  type Tournament,
} from '../src/lib/lobby'
import { REACTIONS, TEAMS } from '../src/lib/lobby'
import { isKnown } from '../src/data/countries'
import { knockoutEvery } from '../src/lib/deck'
import { BET_MS, questionLimit, type Boost, type HintKind } from '../src/lib/game'
import { questionOf } from '../src/lib/question'
import { isKnockout, isSetup, isTogether, limitsOf, tidy, type Setup } from '../src/lib/setup'
import { finishedIn, winnerOf } from '../src/lib/standings'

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
  /** Everything below is by the id of a player, and missing until it is needed. */
  /** Who got the leader's role from the one before. */
  leader?: string
  /** Teams that were changed. The others have the one from their seat. */
  teams?: Record<string, Team>
  /** The teams of the current round, if it has any. */
  sides?: Record<string, Team> | null
  boosts?: Record<string, Boost>
  /** Games won before the current round. */
  wins?: Record<string, number>
  teamWins?: [number, number]
  /** Only in games where the server decides something while they are on. */
  live?: LiveState | null
  /** The wins before the tournament that is on. */
  cup?: { target: number; teams: boolean; wins: Record<string, number>; teamWins: [number, number] } | null
}

interface LiveState {
  index: number
  opensAt: number
  winners: (string | null)[]
  cuts: number
  every: number
  /** Who has dropped out, with the number of the cut. */
  out: Record<string, number>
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
  /** The smaller team when the player came in. */
  team?: Team
  reaction?: Reaction | null
  said?: Said[]
}

interface Taken {
  slot: number
  seat: Seat
  etag?: string
}

const COUNTDOWN_MS = 4_000
/** Time to read how to play, before the first game and before a different kind of game. */
const FIRST_COUNTDOWN_MS = 9_000
/** Between two questions that everybody gets together. Long enough for all to hear that the last one is over. */
const PAUSE_MS = 4_000
/** An answer in the last moment still has to arrive. */
const LATE_MS = 2_500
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
/** When each page that only watches the room was last here. */
const watchersKey = (code: string) => `${code}/watchers`
type Watchers = Record<string, number>
const MAX_WATCHERS = 100
const idOf = ({ slot, seat }: Taken) => `${slot}-${seat.joinedAt}`

async function load(store: Store, code: string) {
  const [watchers, lobby, ...seats] = await Promise.all([
    store.get(watchersKey(code)),
    store.get(lobbyKey(code)),
    ...SLOTS.map((slot) => store.get(seatKey(code, slot))),
  ])
  return {
    lobby: (lobby?.data as Lobby | undefined) ?? null,
    etag: lobby?.etag,
    watchers: (watchers?.data as Watchers | undefined) ?? {},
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
  await Promise.all([...SLOTS.map((slot) => store.delete(seatKey(code, slot))), store.delete(watchersKey(code))])
  await store.delete(lobbyKey(code))
}

const present = (taken: Taken[], now: number) =>
  taken
    .filter(({ seat }) => now - seat.seen <= GONE_MS)
    .sort((a, b) => a.seat.joinedAt - b.seat.joinedAt || a.slot - b.slot)

function leaderOf(players: Taken[], lobby: Lobby, now: number): Taken {
  const here = players.filter(({ seat }) => now - seat.seen <= LEADER_AWAY_MS)
  return here.find((player) => idOf(player) === lobby.leader) ?? here[0] ?? players[0]!
}

const teamOf = (player: Taken, lobby: Lobby): Team => lobby.teams?.[idOf(player)] ?? player.seat.team ?? 0

/** For somebody new. */
function smallerTeam(players: Taken[], lobby: Lobby): Team {
  const second = players.filter((player) => teamOf(player, lobby) === 1).length
  return second < players.length - second ? 1 : 0
}

const progressIn = ({ seat }: Taken, lobby: Lobby): Progress | null =>
  seat.progress?.round === lobby.round ? seat.progress : null

/** The games won, with the current round once everybody has finished it. */
function winsOf(lobby: Lobby, taken: Taken[], now: number): { wins: Record<string, number>; teamWins: [number, number] } {
  const wins = { ...lobby.wins }
  const teamWins: [number, number] = [...(lobby.teamWins ?? ([0, 0] as const))]
  const inRound = (player: Taken) => ({
    results: progressIn(player, lobby)?.results ?? [],
    out: lobby.live?.out[idOf(player)] ?? null,
  })
  const playing = taken.filter(({ seat }) => seat.since < lobby.round)
  const here = present(playing, now)
  const isFinished = finishedIn(lobby, here.map(inRound))
  const finished = (player: Taken) => isFinished(inRound(player))
  if (!lobby.round || !here.every(finished)) return { wins, teamWins }
  const winner = winnerOf(
    playing.map((player) => ({
      id: idOf(player),
      score: progressIn(player, lobby)?.score ?? 0,
      finished: finished(player),
      side: lobby.sides?.[idOf(player)] ?? null,
      out: inRound(player).out,
    })),
  )
  if (winner && 'team' in winner) teamWins[winner.team]++
  else if (winner) wins[winner.player] = (wins[winner.player] ?? 0) + 1
  return { wins, teamWins }
}

/** The tournament with the games won in it. The first with enough of them is the champion. */
function cupOf(lobby: Lobby, { wins, teamWins }: ReturnType<typeof winsOf>): Tournament | null {
  if (!lobby.cup) return null
  const { target, teams, wins: before, teamWins: teamsBefore } = lobby.cup
  const since = Object.fromEntries(Object.entries(wins).map(([id, count]) => [id, count - (before[id] ?? 0)]))
  const teamsSince = teamWins.map((count, team) => count - teamsBefore[team]!) as [number, number]
  const player = Object.keys(since).find((id) => since[id]! >= target)
  const team = TEAMS.find((side) => teamsSince[side] >= target)
  const champion = teams ? (team === undefined ? null : { team }) : player === undefined ? null : { player }
  return { target, wins: since, teamWins: teamsSince, champion }
}

/** Time for a question that everybody gets together, with the most that anybody has. */
function limitOf({ setup, deck, boosts }: Lobby, index: number): number {
  const boost = Object.values(boosts ?? {}).includes('time') ? 'time' : null
  const betting = limitsOf(setup).style === 'bet' ? BET_MS : 0
  return betting + questionLimit({ setup, boost }, questionOf(setup, deck, index))
}

/** Ends a question, or drops somebody out, as soon as that can be decided. Returns the same lobby when nothing changes. */
function advance(lobby: Lobby, taken: Taken[], now: number): Lobby {
  let { live } = lobby
  const { setup, deck, round } = lobby
  if (!live || now < lobby.startsAt) return lobby
  const alive = present(taken, now).filter(
    (player) => player.seat.since < round && live!.out[idOf(player)] === undefined,
  )
  // Nobody waits for somebody whose phone is asleep.
  const here = alive.filter(({ seat }) => now - seat.seen <= AWAY_MS)
  if (!here.length) return lobby
  const answered = (player: Taken) => progressIn(player, lobby)?.results.length ?? 0

  if (isTogether(setup) && live.index < deck.length && now >= live.opensAt) {
    const { index } = live
    const winner =
      limitsOf(setup).style === 'buzzer' ? alive.find((player) => progressIn(player, lobby)?.results[index]) : undefined
    const late = now > live.opensAt + limitOf(lobby, index) + LATE_MS
    if (winner || late || here.every((player) => answered(player) > index)) {
      const winners = [...live.winners, winner ? idOf(winner) : null]
      live = { ...live, index: index + 1, winners, opensAt: now + PAUSE_MS }
    }
  }
  if (isKnockout(setup) && alive.length > 1) {
    const cut = live.cuts + 1
    const until = cut * live.every
    const ready = isTogether(setup) ? live.index >= until : here.every((player) => answered(player) >= until)
    if (until <= deck.length && ready) {
      // Only the questions since the last cut, so everybody starts again from zero.
      const points = (player: Taken) =>
        answered(player) < until && !here.includes(player)
          ? -1
          : (progressIn(player, lobby)?.points ?? []).slice(until - live!.every, until).reduce((a, b) => a + b, 0)
      const fewest = Math.min(...alive.map(points))
      const last = alive.filter((player) => points(player) === fewest)
      const out = { ...live.out }
      // When all are equal, nobody goes.
      if (last.length < alive.length) for (const player of last) out[idOf(player)] = cut
      live = { ...live, cuts: cut, out }
    }
  }
  return live === lobby.live ? lobby : { ...lobby, live }
}

/** Private unless it says otherwise, open for watching unless it says otherwise. */
const optionsOf = ({ listed, spectators }: { listed?: unknown; spectators?: unknown }): RoomOptions => ({
  listed: listed === true,
  spectators: spectators !== false,
})

/** The room as one of its players sees it, or somebody who only watches. */
function roomFor(code: string, me: Taken | null, lobby: Lobby, taken: Taken[], now: number, watchers: Watchers = {}): Room {
  const mine: Taken | null = me && { ...me, seat: { ...me.seat, seen: now } }
  const everybody = mine ? [...taken.filter(({ slot }) => slot !== mine.slot), mine] : taken
  const players = present(everybody, now)
  const totals = winsOf(lobby, everybody, now)
  const { wins, teamWins } = totals
  const { live } = lobby
  return {
    code,
    players: players.map((player) => {
      const { name, seen, since, ready, reaction, said } = player.seat
      const current = progressIn(player, lobby)
      const id = idOf(player)
      return {
        id,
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
        team: teamOf(player, lobby),
        side: lobby.sides?.[id] ?? null,
        boost: lobby.boosts?.[id] ?? null,
        wins: wins[id] ?? 0,
        reaction: reaction ?? null,
        said: said ?? [],
        out: live?.out[id] ?? null,
      }
    }),
    you: mine ? idOf(mine) : '',
    leader: players.length ? idOf(leaderOf(players, lobby, now)) : '',
    next: lobby.next,
    round: lobby.round,
    setup: lobby.setup,
    deck: lobby.deck,
    teamWins,
    startsIn: Math.max(0, lobby.startsAt - now),
    live: live
      ? {
          ...{ index: live.index, winners: live.winners, cuts: live.cuts, every: live.every },
          opensIn: Math.max(0, live.opensAt - now),
        }
      : null,
    cup: cupOf(lobby, totals),
    watching: Object.values(watchers).filter((seen) => now - seen <= AWAY_MS).length,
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
  const { quiz, regions, answer, rules, length } = tidy(value)
  return { quiz, regions, answer, rules, length, ...limitsOf(value) }
}

function cleanSay(value: unknown): { n: number; text: string } | null {
  const { n, text } = (value ?? {}) as { n?: unknown; text?: unknown }
  if (!isCount(n, 1_000_000) || n < 1 || typeof text !== 'string') return null
  const clean = text.replace(/\p{C}/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_SAID)
  return clean ? { n, text: clean } : null
}

function cleanReaction(value: unknown): Reaction | null {
  const { kind, n } = (value ?? {}) as Partial<Reaction>
  return REACTIONS.includes(kind!) && isCount(n, 1_000_000) ? { kind: kind!, n } : null
}

function isDeck(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_DECK &&
    value.every((code) => typeof code === 'string' && isKnown(code)) &&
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
  const counts = (list: unknown, max: number, least = 0) =>
    Array.isArray(list) ? list.slice(0, MAX_DECK).map((n) => (isCount(n - least, max - least) ? n : 0)) : []
  return {
    round,
    score,
    results: results.map(Boolean),
    // Older versions of the page don't send these.
    // Less than nothing after a lost bet.
    points: counts(points, 10_000, -100),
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
  const { lobby, taken, watchers } = loaded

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
      team: smallerTeam(here, lobby),
    }
    for (const slot of SLOTS) {
      if (here.some((player) => player.slot === slot)) continue
      const gone = taken.find((player) => player.slot === slot)
      // Only one of two people joining at the same moment gets a seat. The other tries the next one.
      const condition = gone?.etag ? { onlyIfMatch: gone.etag } : ({ onlyIfNew: true } as const)
      if (await store.set(seatKey(code, slot), seat, condition)) {
        return { token: seat.token, room: roomFor(code, { slot, seat }, lobby, taken, now, watchers) }
      }
    }
    return fail('full')
  }

  if (request.action === 'watch') {
    if (!lobby || !present(taken, now).length) return fail('missing')
    if (!optionsOf(lobby).spectators) return fail('unwatched')
    const viewer = typeof request.viewer === 'string' ? request.viewer.slice(0, 40) : ''
    let seen = watchers
    // Only now and then, and it does not matter if two pages write at once and one is lost for a moment.
    if (viewer && !(now - (watchers[viewer] ?? 0) <= HEARTBEAT_MS)) {
      const fresh = Object.entries(watchers).filter(([, at]) => now - at <= AWAY_MS)
      seen = Object.fromEntries([...fresh.slice(-(MAX_WATCHERS - 1)), [viewer, now]])
      await store.set(watchersKey(code), seen)
    }
    return { token: '', room: roomFor(code, null, lobby, taken, now, seen) }
  }

  if (typeof request.token !== 'string' || !request.token) return fail('invalid')
  const { token } = request
  const me = taken.find(({ seat }) => seat.token === token)
  if (!lobby) return fail('closed')
  // Removed by the leader, or away for so long that somebody else got the seat.
  if (!me) return fail('removed')

  const others = present(taken, now).filter((player) => player !== me)
  const isLeader = () => roomFor(code, me, lobby, taken, now).leader === idOf(me)
  const reply = (current: Lobby, mine = me): LobbyReply => ({ token, room: roomFor(code, mine, current, taken, now, watchers) })
  /** Made on top of what somebody else, or the same player a moment ago, has changed. Null when it no longer makes sense. */
  async function adjust(update: (current: Lobby) => Lobby | null): Promise<LobbyReply> {
    for (let tries = 0; tries < 6; tries++) {
      const found = await store.get(lobbyKey(code))
      if (!found?.etag) return fail('closed')
      const next = update(found.data as Lobby)
      if (!next) return reply(found.data as Lobby)
      if (await store.set(lobbyKey(code), next, { onlyIfMatch: found.etag })) return reply(next)
    }
    return reply(lobby!)
  }
  /** Somebody in the room, by the id in a request. */
  const find = (id: unknown) => present(taken, now).find((player) => idOf(player) === id)

  switch (request.action) {
    case 'sync': {
      const progress = cleanProgress(request.progress) ?? me.seat.progress
      const { ready = me.seat.ready ?? null } = request
      const reaction = cleanReaction(request.reaction) ?? me.seat.reaction ?? null
      if (ready !== null && !isCount(ready, 10_000)) return fail('invalid')
      const say = cleanSay(request.say)
      const old = me.seat.said ?? []
      const said = say && say.n > (old.at(-1)?.n ?? 0) ? [...old, { ...say, at: now }].slice(-KEPT_SAID) : old
      const changed =
        said !== old ||
        ready !== (me.seat.ready ?? null) ||
        reaction?.n !== me.seat.reaction?.n ||
        JSON.stringify(progress) !== JSON.stringify(me.seat.progress)
      const seat: Seat = { ...me.seat, progress, ready, reaction, said, seen: now }
      if (changed || now - me.seat.seen > HEARTBEAT_MS) {
        // With the condition a player who was removed a moment ago doesn't come back. What is lost comes with the next sync.
        await store.set(seatKey(code, me.slot), seat, me.etag ? { onlyIfMatch: me.etag } : undefined)
      }
      const mine = { ...me, seat }
      const all = taken.map((player) => (player === me ? mine : player))
      let current = lobby
      let { etag } = loaded
      // Of two right answers at the same moment only one can be written on top of the lobby as it was. The other sees who was first.
      for (let tries = 0; tries < 4; tries++) {
        const next = advance(current, all, now)
        if (next === current || !etag) break
        if (await store.set(lobbyKey(code), next, { onlyIfMatch: etag })) {
          current = next
          break
        }
        const found = await store.get(lobbyKey(code))
        if (!found) return fail('closed')
        current = found.data as Lobby
        etag = found.etag
      }
      return reply(current, mine)
    }
    case 'choose': {
      const setup = cleanSetup(request.setup)
      if (!setup) return fail('invalid')
      return isLeader() ? adjust((current) => ({ ...current, next: setup })) : reply(lobby)
    }
    case 'options':
      return isLeader() ? adjust((current) => ({ ...current, ...optionsOf(request) })) : reply(lobby)
    case 'team': {
      const { player, team } = request
      if (!TEAMS.includes(team) || !find(player)) return fail('invalid')
      if (player !== idOf(me) && !isLeader()) return reply(lobby)
      return adjust((current) => ({ ...current, teams: { ...current.teams, [player]: team } }))
    }
    case 'boost': {
      const { player, boost } = request
      if (![null, 'hint', 'time'].includes(boost) || !find(player)) return fail('invalid')
      if (!isLeader()) return reply(lobby)
      return adjust((current) => {
        const { [player]: _, ...others } = current.boosts ?? {}
        return { ...current, boosts: boost ? { ...others, [player]: boost } : others }
      })
    }
    case 'lead':
      // The other player may have left a moment ago.
      if (!isLeader() || !find(request.player)) return reply(lobby)
      return adjust((current) => ({ ...current, leader: request.player }))
    case 'remove': {
      const player = find(request.player)
      if (!isLeader() || !player || player === me) return reply(lobby)
      await store.delete(seatKey(code, player.slot))
      return { token, room: roomFor(code, me, lobby, taken.filter((other) => other !== player), now) }
    }
    case 'start': {
      const setup = cleanSetup(request.setup)
      if (!setup || !isDeck(request.deck)) return fail('invalid')
      if (!others.length || request.round !== lobby.round || !isLeader()) return reply(lobby)
      const teams = present(taken, now).map((player) => [idOf(player), teamOf(player, lobby)] as const)
      const sides = limitsOf(setup).teams ? Object.fromEntries(teams) : null
      if (sides && new Set(Object.values(sides)).size < 2) return reply(lobby)
      const limits = limitsOf(setup)
      const old = limitsOf(lobby.setup)
      const familiar =
        lobby.round > 0 &&
        setup.quiz === lobby.setup.quiz &&
        setup.answer === lobby.setup.answer &&
        limits.style === old.style &&
        limits.screen === old.screen
      const startsAt = now + (familiar ? COUNTDOWN_MS : FIRST_COUNTDOWN_MS)
      const totals = winsOf(lobby, taken, now)
      const goesOn =
        lobby.cup?.target === limits.cup && lobby.cup.teams === limits.teams && !cupOf(lobby, totals)?.champion
      const every = isKnockout(setup) ? knockoutEvery(teams.length) : 0
      const next: Partial<Lobby> = {
        next: setup,
        setup,
        round: lobby.round + 1,
        sides,
        ...totals,
        cup: !limits.cup ? null : goesOn ? lobby.cup : { target: limits.cup, teams: limits.teams, ...totals },
        deck: request.deck,
        startsAt,
        live: every || isTogether(setup) ? { index: 0, opensAt: startsAt, winners: [], cuts: 0, every, out: {} } : null,
      }
      return adjust((current) => (current.round === lobby.round ? { ...current, ...next } : null))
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
      const isFinished = finishedIn(room, playing)
      const on = playing.some((player) => !isFinished(player))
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
