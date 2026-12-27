import { beforeEach, describe, expect, it } from 'vitest'
import type { LobbyRequest, Room } from '../src/lib/lobby'
import { normalizeCode } from '../src/lib/lobby'
import { ABANDONED_MS, cleanUp, handleLobby, type Store } from './lobby'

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
const create = { action: 'create', name: 'Ana', setup: { quiz: 'flags', region: 'europe', answer: 'type', rules: 'versus', length: 10 } }
const join = { action: 'join', name: 'Bor' }
const deck = ['si', 'hr', 'it']

beforeEach(() => {
  store = memoryStore()
  now = 1_000_000
  tokens = 0
})

describe('lobby', () => {
  it('lets one friend join, however the code is typed', async () => {
    const host = await ok(create)
    const guest = await send(join, ' Fox MOON 12 ')
    expect(guest).toMatchObject({ room: { slot: 'guest', opponent: { name: 'Ana' } } })
    expect(await send(join)).toEqual({ error: 'full' })
    expect((await ok({ action: 'sync', token: host.token, progress: null })).room.opponent?.name).toBe('Bor')
  })

  it('gives the place to one of two people joining at once', async () => {
    await ok(create)
    const replies = await Promise.all([send(join), send({ ...join, name: 'Cene' })])
    expect(replies.filter((r) => 'error' in r)).toEqual([{ error: 'full' }])
  })

  it('refuses a code in use, and frees it once abandoned', async () => {
    await ok(create)
    expect(await send(create)).toEqual({ error: 'taken' })
    now += ABANDONED_MS + 1
    expect(await send(join)).toEqual({ error: 'missing' })
    expect(await send(create)).toMatchObject({ room: { slot: 'host' } })
  })

  it('is started by the host once a friend is there', async () => {
    const host = await ok(create)
    const start = { action: 'start', round: 0, deck }
    expect((await ok({ ...start, token: host.token })).room.round).toBe(0)
    const guest = await ok(join)
    expect((await ok({ ...start, token: guest.token })).room.round).toBe(0)
    expect((await ok({ ...start, token: host.token })).room).toMatchObject({ round: 1, deck, startsIn: 4000 })
    now += 1000
    expect((await ok({ action: 'sync', token: guest.token, progress: null })).room).toMatchObject({
      round: 1,
      deck,
      startsIn: 3000,
    })
  })

  it('shares progress and starts a rematch only once', async () => {
    const host = await ok(create)
    const guest = await ok(join)
    await ok({ action: 'start', token: host.token, round: 0, deck })
    await ok({ action: 'sync', token: guest.token, progress: { round: 1, results: [true, false], score: 120 } })
    const sync = { action: 'sync', token: host.token, progress: null }
    expect((await ok(sync)).room.opponent).toMatchObject({ results: [true, false], score: 120 })

    const rematch = (token: string, first: string) =>
      ok({ action: 'start', token, round: 1, deck: [first, 'at'] })
    const [a, b] = await Promise.all([rematch(guest.token, 'fr'), rematch(host.token, 'de')])
    expect(a.room.round).toBe(2)
    expect(b.room.deck).toEqual(a.room.deck)
    // The score of the previous round no longer counts.
    expect((await ok(sync)).room.opponent).toMatchObject({ results: [], score: 0 })
  })

  it('shows who is away or has left', async () => {
    const host = await ok(create)
    const guest = await ok(join)
    now += 30_000
    const sync = { action: 'sync', token: host.token, progress: null }
    expect((await ok(sync)).room.opponent?.away).toBe(true)
    await send({ action: 'leave', token: guest.token })
    expect((await ok(sync)).room.opponent).toBeNull()
    expect(await send({ action: 'sync', token: guest.token, progress: null })).toEqual({ error: 'closed' })
    await send({ action: 'leave', token: host.token })
    expect(await store.list()).toEqual([])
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
      { action: 'start', token: host.token, round: 0, deck: ['<b>'] },
      { action: 'start', token: host.token, round: 0, deck: ['si', 'si'] },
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
    expect(await cleanUp(store, now)).toBe(1)
    expect((await store.list()).sort()).toEqual(['new-lobby/host', 'new-lobby/lobby'])
  })
})

it('normalizes codes', () => {
  expect(normalizeCode('  Črni Maček!! ')).toBe('crni-macek')
  expect(normalizeCode('---')).toBe('')
})
