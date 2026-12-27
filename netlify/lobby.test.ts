import { beforeEach, describe, expect, it } from 'vitest'
import type { LobbyRequest, Room } from '../src/lib/lobby'
import { normalizeCode } from '../src/lib/lobby'
import { ABANDONED_MS, cleanUp, GONE_MS, handleLobby, openRooms, type Store } from './lobby'

function memoryStore(): Store {
  const items = new Map<string, { json: string; etag: string }>()
  let version = 0
  return {
    async get(key) {
      const item = items.get(key)
      return item ? { data: JSON.parse(item.json), etag: item.etag } : null
    },
    async set(key, value, condition) {
      if (condition && 'onlyIfNew' in condition && items.has(key)) return false
      if (condition && 'onlyIfMatch' in condition && items.get(key)?.etag !== condition.onlyIfMatch) return false
      items.set(key, { json: JSON.stringify(value), etag: String(++version) })
      return true
    },
    async delete(key) {
      items.delete(key)
    },
    async list() {
      return [...items.keys()]
    },
  }
}

let store: Store
let now: number
let tokens: number
const send = (request: unknown, code = 'fox-moon-12') =>
  handleLobby(store, code, request as LobbyRequest, now, () => `token-${++tokens}`)
async function ok(request: unknown): Promise<{ room: Room; token: string }> {
  const reply = await send(request)
  if ('error' in reply) throw new Error(reply.error)
  return reply
}
const setup = { quiz: 'flags', regions: ['europe'], answer: 'type', rules: 'versus', length: 10 }
const create = { action: 'create', name: 'Ana', setup, listed: true }
const join = { action: 'join', name: 'Bor' }
const deck = ['si', 'hr', 'it']
const start = { action: 'start', round: 0, setup, deck }
const sync = (token: string, progress: unknown = null) => ({ action: 'sync', token, progress })
const names = (room: Room) => room.players.map(({ name }) => name)
const nameOf = (room: Room, id: string) => room.players.find((player) => player.id === id)?.name

beforeEach(() => {
  store = memoryStore()
  now = 1_000_000
  tokens = 0
})

describe('lobby', () => {
  it('lets friends join, however the code is typed', async () => {
    const host = await ok(create)
    now++
    const guest = await send(join, ' Fox MOON 12 ')
    if ('error' in guest) throw new Error(guest.error)
    expect(names(guest.room)).toEqual(['Ana', 'Bor'])
    expect(nameOf(guest.room, guest.room.you)).toBe('Bor')
    expect(nameOf(guest.room, guest.room.leader)).toBe('Ana')
    expect(names((await ok(sync(host.token))).room)).toEqual(['Ana', 'Bor'])
  })

  it('has room for eight, also when they all join at once', async () => {
    await ok(create)
    const replies = await Promise.all(Array.from({ length: 9 }, () => send(join)))
    expect(replies.filter((reply) => 'error' in reply)).toEqual([{ error: 'full' }, { error: 'full' }])
    const seats = (await store.list()).filter((key) => key !== 'fox-moon-12/lobby')
    expect(seats).toHaveLength(8)
  })

  it('passes on the points, tries and hints, also without them from an older page', async () => {
    const host = await ok(create)
    const mine = async (progress: object) => (await ok(sync(host.token, { round: 0, results: [true, false], score: 1, ...progress }))).room.players[0]
    expect(await mine({})).toMatchObject({ results: [true, false], points: [], tries: [], hints: [] })
    expect(await mine({ points: [90, -1], tries: [2, 'x'], hints: [['fact', 7, '<b>'], 0] })).toMatchObject({
      points: [90, 0],
      tries: [2, 0],
      hints: [['fact'], []],
    })
  })

  it('shows who is ready, until the next game starts', async () => {
    const host = await ok(create)
    now++
    const guest = await ok(join)
    const ready = async () => (await ok(sync(host.token))).room.players.map((player) => player.ready)
    expect(await ready()).toEqual([false, false])
    await ok({ ...sync(guest.token), ready: 0 })
    expect(await ready()).toEqual([false, true])
    await ok(sync(guest.token))
    expect(await ready()).toEqual([false, true])
    await ok({ ...sync(guest.token), ready: null })
    expect(await ready()).toEqual([false, false])
    await ok({ ...sync(guest.token), ready: 0 })
    await ok({ ...start, token: host.token })
    expect(await ready()).toEqual([false, false])
    expect(await send({ ...sync(guest.token), ready: 'yes' })).toEqual({ error: 'invalid' })
  })

  it('tells two players with the same name apart', async () => {
    await ok(create)
    now++
    expect(names((await ok({ ...join, name: 'ana' })).room)).toEqual(['Ana', 'ana 2'])
  })

  it('refuses a code in use, and frees it once abandoned', async () => {
    await ok(create)
    expect(await send(create)).toEqual({ error: 'taken' })
    now += ABANDONED_MS + 1
    expect(await send(join)).toEqual({ error: 'missing' })
    expect(names((await ok(create)).room)).toEqual(['Ana'])
  })

  it('is started by the leader once a friend is there', async () => {
    const host = await ok(create)
    expect((await ok({ ...start, token: host.token })).room.round).toBe(0)
    now++
    const guest = await ok(join)
    expect((await ok({ ...start, token: guest.token })).room.round).toBe(0)
    expect((await ok({ ...start, token: host.token })).room).toMatchObject({ round: 1, deck, startsIn: 9000 })
    now += 1000
    expect((await ok(sync(guest.token))).room).toMatchObject({ round: 1, deck, startsIn: 8000 })
  })

  it('stays open for another, different game', async () => {
    const host = await ok(create)
    now++
    const guest = await ok(join)
    await ok({ ...start, token: host.token })
    await ok(sync(guest.token, { round: 1, results: [true, false], score: 120 }))
    expect((await ok(sync(host.token))).room.players[1]).toMatchObject({ results: [true, false], score: 120 })

    const capitals = { ...setup, quiz: 'capitals', regions: ['africa'] }
    await ok({ action: 'choose', token: guest.token, setup: capitals })
    expect((await ok(sync(guest.token))).room.next).toEqual(setup)
    await ok({ action: 'choose', token: host.token, setup: capitals })
    // The game that is on stays the same while the next one is chosen.
    expect((await ok(sync(guest.token))).room).toMatchObject({ setup, next: capitals, round: 1 })

    const again = { ...start, token: host.token, round: 1, setup: capitals, deck: ['eg', 'ke'] }
    const [a, b] = await Promise.all([ok(again), ok({ ...again, deck: ['ke', 'eg'] })])
    expect(a.room.round).toBe(2)
    expect(b.room.deck).toEqual(a.room.deck)
    const { room } = await ok(sync(guest.token))
    expect(room).toMatchObject({ setup: capitals, round: 2, startsIn: 9000 })
    // The score of the previous round no longer counts.
    expect(room.players[1]).toMatchObject({ results: [], score: 0, playing: true })
    // The same kind of game again needs no time to read the instructions.
    expect((await ok({ ...again, round: 2 })).room.startsIn).toBe(4000)
  })

  it('lets somebody who comes late play from the next round', async () => {
    const host = await ok(create)
    now++
    await ok(join)
    await ok({ ...start, token: host.token })
    now++
    const late = await ok({ ...join, name: 'Cene' })
    expect(late.room.players.map(({ playing }) => playing)).toEqual([true, true, false])
    await ok({ ...start, token: host.token, round: 1 })
    expect((await ok(sync(late.token))).room.players.map(({ playing }) => playing)).toEqual([true, true, true])
  })

  it('passes the lead on while the leader is away', async () => {
    const host = await ok(create)
    now++
    const guest = await ok(join)
    now += 30_000
    const { room } = await ok(sync(guest.token))
    expect(room.players[0]).toMatchObject({ name: 'Ana', away: true })
    expect(nameOf(room, room.leader)).toBe('Ana')
    now += 40_000
    const later = (await ok(sync(guest.token))).room
    expect(nameOf(later, later.leader)).toBe('Bor')
    const back = (await ok(sync(host.token))).room
    expect(nameOf(back, back.leader)).toBe('Ana')
  })

  it('hides players who are gone for minutes, and gives their seat away', async () => {
    const host = await ok(create)
    for (let i = 1; i < 8; i++) await ok({ ...join, name: `P${i}` })
    now += GONE_MS + 1
    expect(names((await ok(sync(host.token))).room)).toEqual(['Ana'])
    expect(names((await ok({ ...join, name: 'New' })).room)).toEqual(['Ana', 'New'])
  })

  it('goes on when the leader leaves, and closes after the last one', async () => {
    const host = await ok(create)
    now++
    const guest = await ok(join)
    expect(await send({ action: 'leave', token: host.token })).toEqual({ error: 'closed' })
    expect(await send(sync(host.token))).toEqual({ error: 'closed' })
    const { room } = await ok(sync(guest.token))
    expect(names(room)).toEqual(['Bor'])
    expect(room.leader).toBe(room.you)
    await send({ action: 'leave', token: guest.token })
    expect(await store.list()).toEqual([])
  })

  it('can be watched without taking a seat', async () => {
    expect(await send({ action: 'watch' })).toEqual({ error: 'missing' })
    const host = await ok(create)
    now++
    await ok(join)
    await ok({ ...start, token: host.token })
    await ok(sync(host.token, { round: 1, results: [true], score: 150 }))
    const { room, token } = await ok({ action: 'watch' })
    expect(token).toBe('')
    expect(room).toMatchObject({ you: '', round: 1, deck })
    expect(room.players.map(({ name, score }) => [name, score])).toEqual([['Ana', 150], ['Bor', 0]])
    now += GONE_MS + 1
    expect(await send({ action: 'watch' })).toEqual({ error: 'missing' })
  })

  it('shows open rooms, but not private or empty ones', async () => {
    const host = await ok(create)
    await send({ ...create, listed: false }, 'secret')
    await send({ ...create, name: 'Eva' }, 'empty')
    now += 30_000
    await ok(sync(host.token))
    await ok(join)
    const waiting = { code: 'fox-moon-12', leader: 'Ana', players: 2, setup, question: null, length: 0, spectators: true }
    expect(await openRooms(store, now)).toEqual([waiting])

    await ok({ ...start, token: host.token })
    await ok(sync(host.token, { round: 1, results: [true], score: 150 }))
    expect(await openRooms(store, now)).toEqual([{ ...waiting, question: 2, length: 3 }])
  })

  it('lets the leader make the room private and forbid watching', async () => {
    const host = await ok(create)
    now++
    const guest = await ok(join)
    expect(guest.room).toMatchObject({ listed: true, spectators: true })
    const closed = { action: 'options', listed: false, spectators: false }
    expect((await ok({ ...closed, token: guest.token })).room).toMatchObject({ listed: true, spectators: true })
    expect((await ok({ ...closed, token: host.token })).room).toMatchObject({ listed: false, spectators: false })
    expect(await openRooms(store, now)).toEqual([])
    expect(await send({ action: 'watch' })).toEqual({ error: 'unwatched' })
    expect(names((await ok({ ...join, name: 'Eva' })).room)).toHaveLength(3)

    await ok({ ...closed, spectators: true, token: host.token })
    expect((await ok({ action: 'watch' })).room.listed).toBe(false)
  })

  it('rejects bad requests', async () => {
    const host = await ok(create)
    for (const bad of [
      null,
      {},
      { ...create, name: '  ' },
      { ...create, setup: { ...create.setup, quiz: 'chess' } },
      { ...create, setup: { ...create.setup, rules: 'time' } },
      { ...create, setup: null },
      { ...start, token: host.token, deck: ['<b>'] },
      { ...start, token: host.token, setup: { ...setup, regions: ['mars'] } },
      { action: 'choose', token: host.token, setup: null },
      { ...start, token: host.token, deck: ['si', 'si'] },
      { action: 'sync', token: { $ne: 1 } },
    ]) {
      expect(await send(bad), JSON.stringify(bad)).toEqual({ error: 'invalid' })
    }
    expect(await send(create, 'a')).toEqual({ error: 'invalid' })
    expect(await send({ action: 'sync', token: 'guess', progress: null })).toEqual({ error: 'closed' })
  })

  it('cleans up abandoned lobbies only', async () => {
    await send(create, 'old-lobby')
    now += ABANDONED_MS + 1
    await send(create, 'new-lobby')
    // From before there was room for more than two.
    await store.set('older/lobby', { createdAt: 0 })
    await store.set('older/guest', { name: 'Bor' })
    expect(await cleanUp(store, now)).toBe(2)
    expect((await store.list()).sort()).toEqual(['new-lobby/lobby', 'new-lobby/p0'])
  })
})

it('normalizes codes', () => {
  expect(normalizeCode('  Črni Maček!! ')).toBe('crni-macek')
  expect(normalizeCode('---')).toBe('')
})
