import type { Store } from './lobby'

/** Copies of somebody's statistics, on the way to their other device. */
interface Parcel {
  data: unknown
  at: number
}

export const KEPT_MS = 24 * 60 * 60_000
export const MAX_SIZE = 250_000
/** Without letters and numbers that look alike. */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const LENGTH = 8

export type TransferReply = { code: string } | { data: unknown } | { error: 'invalid' | 'missing' }

/** "k7pm 3xqd" is the same as "K7PM-3XQD". */
const clean = (code: unknown): string => (typeof code === 'string' ? code.toUpperCase().replace(/[^A-Z0-9]/g, '') : '')

export function newCode(random: (count: number) => Uint32Array = (count) => crypto.getRandomValues(new Uint32Array(count))): string {
  return [...random(LENGTH)].map((n) => LETTERS[n % LETTERS.length]).join('')
}

export async function handleTransfer(store: Store, request: unknown, now: number, makeCode = newCode): Promise<TransferReply> {
  const { action, data, code } = (request ?? {}) as { action?: unknown; data?: unknown; code?: unknown }
  if (action === 'save') {
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return { error: 'invalid' }
    const parcel: Parcel = { data, at: now }
    for (let tries = 0; tries < 5; tries++) {
      const key = makeCode()
      if (await store.set(key, parcel, { onlyIfNew: true })) return { code: `${key.slice(0, 4)}-${key.slice(4)}` }
    }
    return { error: 'invalid' }
  }
  if (action !== 'load') return { error: 'invalid' }
  const key = clean(code)
  const parcel = key.length === LENGTH ? ((await store.get(key))?.data as Parcel | undefined) : undefined
  if (!parcel || now - parcel.at > KEPT_MS) return { error: 'missing' }
  return { data: parcel.data }
}

export async function cleanUpTransfers(store: Store, now: number): Promise<number> {
  let removed = 0
  for (const key of await store.list()) {
    const parcel = (await store.get(key))?.data as Parcel | undefined
    if (parcel && now - parcel.at <= KEPT_MS) continue
    await store.delete(key)
    removed++
  }
  return removed
}
