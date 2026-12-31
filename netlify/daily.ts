import { MAX_NAME } from '../src/lib/lobby'
import type { Store } from './lobby'

/** One player's daily challenge, as the board keeps it. */
interface Entry {
  id: string
  name: string
  score: number
  right: number
  at: number
}

export interface BoardRow {
  name: string
  score: number
  right: number
  you: boolean
}

export type DailyReply = { rows: BoardRow[]; rank: number | null; total: number } | { error: 'invalid' }

/** The best ones shown, and how many the board remembers at all. */
export const SHOWN = 20
const KEPT = 500
/** Ten questions can't give more, with every bonus. */
const MAX_SCORE = 10_000
const DAY_MS = 24 * 60 * 60_000

const better = (a: Entry, b: Entry) => b.score - a.score || b.right - a.right || a.at - b.at

/** The player's own day, which is at most a day away from the server's, wherever the player is. */
function isDay(value: unknown, now: number): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const noon = Date.parse(`${value}T12:00:00Z`)
  return Math.abs(noon - now) <= 1.5 * DAY_MS
}

const cleanName = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME) : ''
const isId = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9]{8,40}$/.test(value)
const isCount = (value: unknown, max: number): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max

function replyFor(entries: Entry[], id: unknown): DailyReply {
  const index = entries.findIndex((entry) => entry.id === id)
  return {
    rows: entries.slice(0, SHOWN).map(({ id: who, name, score, right }) => ({ name, score, right, you: who === id })),
    rank: index < 0 ? null : index + 1,
    total: entries.length,
  }
}

/** The board of one day: everybody who finished that day's flags and wrote a name, the best first. */
export async function handleDaily(store: Store, request: unknown, now: number): Promise<DailyReply> {
  const { action, day, id, name, score, right } = (request ?? {}) as Record<string, unknown>
  if (!isDay(day, now)) return { error: 'invalid' }
  if (action === 'list') {
    const found = (await store.get(day))?.data as Entry[] | undefined
    return replyFor(found ?? [], id)
  }
  if (action !== 'submit') return { error: 'invalid' }
  const clean = cleanName(name)
  if (!isId(id) || !clean || !isCount(score, MAX_SCORE) || !isCount(right, 10)) return { error: 'invalid' }
  // Two players finishing at the same moment: the second one tries again on top of the first.
  for (let tries = 0; tries < 6; tries++) {
    const found = await store.get(day)
    const entries = [...((found?.data as Entry[] | undefined) ?? [])]
    const mine = entries.find((entry) => entry.id === id)
    // The first result counts. Only the name can still change.
    if (mine) mine.name = clean
    else entries.push({ id, name: clean, score, right, at: now })
    entries.sort(better)
    const kept = entries.slice(0, KEPT)
    const condition = found?.etag ? { onlyIfMatch: found.etag } : found ? undefined : ({ onlyIfNew: true } as const)
    if (await store.set(day, kept, condition)) return replyFor(kept, id)
  }
  return { error: 'invalid' }
}

/** Boards older than a few days are no longer shown anywhere. */
export async function cleanUpBoards(store: Store, now: number): Promise<number> {
  let removed = 0
  for (const key of await store.list()) {
    const noon = Date.parse(`${key}T12:00:00Z`)
    if (Number.isNaN(noon) || now - noon > 3 * DAY_MS) {
      await store.delete(key)
      removed++
    }
  }
  return removed
}
