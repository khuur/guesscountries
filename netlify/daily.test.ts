import { expect, it } from 'vitest'
import { cleanUpBoards, handleDaily, SHOWN } from './daily'
import type { Store } from './lobby'

function memoryStore(): Store {
  const items = new Map<string, string>()
  return {
    get: async (key) => (items.has(key) ? { data: JSON.parse(items.get(key)!) } : null),
    async set(key, value, condition) {
      if (condition && 'onlyIfNew' in condition && items.has(key)) return false
      items.set(key, JSON.stringify(value))
      return true
    },
    delete: async (key) => void items.delete(key),
    list: async () => [...items.keys()],
  }
}

const now = Date.parse('2027-01-31T10:00:00Z')
const day = '2027-01-31'
const submit = (id: string, name: string, score: number, right = 5) => ({ action: 'submit', day, id, name, score, right })

it('ranks the players of a day, the best first, and tells each one where they are', async () => {
  const store = memoryStore()
  await handleDaily(store, submit('aaaaaaaa', 'Ana', 500), now)
  await handleDaily(store, submit('bbbbbbbb', 'Bor', 900), now + 1)
  const reply = await handleDaily(store, submit('cccccccc', 'Cene', 500, 6), now + 2)
  expect(reply).toEqual({
    rows: [
      { name: 'Bor', score: 900, right: 5, you: false },
      { name: 'Cene', score: 500, right: 6, you: true },
      { name: 'Ana', score: 500, right: 5, you: false },
    ],
    rank: 2,
    total: 3,
  })
  expect(await handleDaily(store, { action: 'list', day, id: 'aaaaaaaa' }, now)).toMatchObject({ rank: 3, total: 3 })
  expect(await handleDaily(store, { action: 'list', day }, now)).toMatchObject({ rank: null })
})

it('keeps the first result, but lets the name change', async () => {
  const store = memoryStore()
  await handleDaily(store, submit('aaaaaaaa', 'Ana', 500), now)
  const reply = await handleDaily(store, submit('aaaaaaaa', 'Ana B.', 2000), now)
  expect(reply).toMatchObject({ rows: [{ name: 'Ana B.', score: 500 }], total: 1 })
})

it('shows only the best ones', async () => {
  const store = memoryStore()
  for (let i = 0; i < SHOWN + 5; i++) await handleDaily(store, submit(`player${String(i).padStart(3, '0')}`, `P${i}`, i), now)
  const reply = await handleDaily(store, { action: 'list', day, id: 'player000' }, now)
  expect(reply).toMatchObject({ rank: SHOWN + 5, total: SHOWN + 5 })
  if ('rows' in reply) expect(reply.rows).toHaveLength(SHOWN)
})

it('refuses other days, empty names and impossible scores', async () => {
  const store = memoryStore()
  expect(await handleDaily(store, { ...submit('aaaaaaaa', 'Ana', 5), day: '2026-12-01' }, now)).toEqual({ error: 'invalid' })
  expect(await handleDaily(store, submit('aaaaaaaa', '  ', 5), now)).toEqual({ error: 'invalid' })
  expect(await handleDaily(store, submit('aaaaaaaa', 'Ana', 99_999), now)).toEqual({ error: 'invalid' })
  expect(await handleDaily(store, submit('a', 'Ana', 5), now)).toEqual({ error: 'invalid' })
  expect(await store.list()).toEqual([])
})

it('forgets old boards', async () => {
  const store = memoryStore()
  await handleDaily(store, submit('aaaaaaaa', 'Ana', 5), now)
  expect(await cleanUpBoards(store, now + 2 * 86_400_000)).toBe(0)
  expect(await cleanUpBoards(store, now + 4 * 86_400_000)).toBe(1)
})
