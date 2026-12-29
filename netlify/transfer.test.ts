import { expect, it } from 'vitest'
import type { Store } from './lobby'
import { cleanUpTransfers, handleTransfer, KEPT_MS, newCode } from './transfer'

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

it('gives back what was stored under a code, for a day', async () => {
  const store = memoryStore()
  const codes = ['K7PM3XQD', 'K7PM3XQD', 'AAAABBBB']
  const make = () => codes.shift()!
  const data = { stats: { games: 3 } }
  expect(await handleTransfer(store, { action: 'save', data }, 0, make)).toEqual({ code: 'K7PM-3XQD' })
  // The same code again would lose the first one.
  expect(await handleTransfer(store, { action: 'save', data: { stats: {} } }, 0, make)).toEqual({ code: 'AAAA-BBBB' })
  expect(await handleTransfer(store, { action: 'load', code: ' k7pm 3xqd' }, KEPT_MS)).toEqual({ data })
  expect(await handleTransfer(store, { action: 'load', code: 'K7PM-3XQD' }, KEPT_MS + 1)).toEqual({ error: 'missing' })
  expect(await cleanUpTransfers(store, KEPT_MS)).toBe(0)
  expect(await cleanUpTransfers(store, KEPT_MS + 1)).toBe(2)
  expect(await store.list()).toEqual([])
})

it('refuses anything else', async () => {
  const store = memoryStore()
  for (const request of [null, {}, { action: 'save' }, { action: 'save', data: [1] }, { action: 'save', data: 'x' }]) {
    expect(await handleTransfer(store, request, 0)).toEqual({ error: 'invalid' })
  }
  for (const code of [undefined, 7, '', 'K7PM', '../lobby', 'K7PM-3XQD-1']) {
    expect(await handleTransfer(store, { action: 'load', code }, 0)).toEqual({ error: 'missing' })
  }
  expect(newCode()).toMatch(/^[A-HJKMNP-Z2-9]{8}$/)
})
