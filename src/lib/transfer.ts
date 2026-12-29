import { BADGES } from './badges'
import { checkDaily, type Daily } from './daily'
import { QUIZZES } from './setup'
import type { Stats, Tally } from './stats'
import { loadBadges, loadBests, loadDaily, loadStats, saveBadges, saveBests, saveDaily, saveStats, type Bests } from './storage'

// Moves statistics to another device through netlify/functions/transfer.mts.

export type TransferRequest = { action: 'save'; data: unknown } | { action: 'load'; code: string }
export type TransferError = 'missing' | 'busy' | 'network'

/** What goes to another device. No name, and nothing about rooms. */
interface Belongings {
  stats: Stats
  bests: Bests
  badges: string[]
  daily: Daily | null
}

const collect = (): Belongings => ({
  stats: loadStats(),
  bests: loadBests(),
  badges: loadBadges() ?? [],
  daily: loadDaily(),
})

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const count = (value: unknown): number => (Number.isInteger(value) && (value as number) > 0 ? (value as number) : 0)

/** Only numbers and dates that make sense, whoever sent them. */
function cleanTally(value: unknown): Tally | null {
  if (!isObject(value)) return null
  const { right, wrong, known, level, due } = value
  const tally: Tally = { right: count(right), wrong: count(wrong), known: known === true }
  if (!tally.right && !tally.wrong) return null
  if (typeof due === 'string' && /^\d{4}-\d\d-\d\d$/.test(due)) return { ...tally, level: Math.min(count(level), 5), due }
  return tally
}

const answers = ({ right, wrong }: Tally): number => right + wrong

/** Both devices together. For each country the one with more answers counts, so doing it twice changes nothing. */
export function merge(mine: Belongings, theirs: unknown): Belongings {
  if (!isObject(theirs)) return mine
  const stats = isObject(theirs.stats) ? theirs.stats : {}
  const versus = isObject(stats.versus) ? stats.versus : {}
  const tallies = { ...mine.stats.tallies }
  for (const [key, value] of Object.entries(isObject(stats.tallies) ? stats.tallies : {})) {
    const tally = cleanTally(value)
    if (!tally || !/^[a-zA-Z]{1,20}:[a-z0-9-]{2,10}$/.test(key)) continue
    const old = tallies[key]
    if (!old || answers(tally) > answers(old)) tallies[key] = tally
  }
  const bests = { ...mine.bests }
  for (const [key, score] of Object.entries(isObject(theirs.bests) ? theirs.bests : {})) {
    if (key.length <= 120 && count(score) > (bests[key] ?? 0)) bests[key] = count(score)
  }
  const badges = Array.isArray(theirs.badges) ? theirs.badges : []
  let daily: Daily | null = null
  try {
    daily = checkDaily(theirs.daily)
  } catch {
    // Not a game of this version.
  }
  const further = daily && (!mine.daily || daily.date > mine.daily.date || (daily.date === mine.daily.date && daily.game.results.length > mine.daily.game.results.length))
  return {
    stats: {
      games: Math.max(mine.stats.games, count(stats.games)),
      bestStreak: Math.max(mine.stats.bestStreak, count(stats.bestStreak)),
      versus: {
        win: Math.max(mine.stats.versus.win, count(versus.win)),
        loss: Math.max(mine.stats.versus.loss, count(versus.loss)),
        draw: Math.max(mine.stats.versus.draw, count(versus.draw)),
      },
      tallies,
      quizzes: QUIZZES.filter((quiz) => mine.stats.quizzes.includes(quiz) || (Array.isArray(stats.quizzes) && stats.quizzes.includes(quiz))),
      dailies: Math.max(mine.stats.dailies, count(stats.dailies)),
      late: Math.max(mine.stats.late, count(stats.late)),
    },
    bests,
    badges: BADGES.filter((badge) => mine.badges.includes(badge) || badges.includes(badge)),
    daily: further ? daily : mine.daily,
  }
}

async function ask(request: TransferRequest): Promise<Record<string, unknown> | { error: TransferError }> {
  try {
    const response = await fetch('/api/transfer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(15_000),
    })
    if (response.status === 429) return { error: 'busy' }
    const reply: unknown = await response.json()
    return isObject(reply) ? reply : { error: 'network' }
  } catch {
    return { error: 'network' }
  }
}

/** Keeps a copy on the server for a day, under a code. */
export async function takeAway(): Promise<{ code: string } | { error: TransferError }> {
  const reply = await ask({ action: 'save', data: collect() })
  return 'code' in reply && typeof reply.code === 'string' ? { code: reply.code } : { error: reply.error === 'busy' ? 'busy' : 'network' }
}

/** Null when it worked. The page has to be loaded again to show it. */
export async function bringHere(code: string): Promise<TransferError | null> {
  const reply = await ask({ action: 'load', code })
  if ('error' in reply) return reply.error as TransferError
  const all = merge(collect(), reply.data)
  saveStats(all.stats)
  saveBests(all.bests)
  saveBadges(BADGES.filter((badge) => all.badges.includes(badge)))
  saveDaily(all.daily)
  return null
}
