import type { Country } from '../data/countries'
import { dayAfter, dayOf, isLate } from './daily'
import type { Game, Result } from './game'
import type { Topic } from './question'
import type { Quiz } from './setup'

export interface Tally {
  right: number
  wrong: number
  /** Whether the last answer was right. */
  known: boolean
  /** How many times in a row it was known when it came back. Both are missing until it is answered again after this was added. */
  level?: number
  /** The day when it should come back, for example "2027-01-31". */
  due?: string
}

/** What is known comes back after so many days, each time later. */
const STEPS = [1, 3, 7, 21, 60]

/** When to ask again. */
function schedule(old: Tally, { correct, tries, hints }: Result, today: string): Pick<Tally, 'level' | 'due'> {
  const { level = 0, due } = old
  if (!correct) return { level: 0, due: today }
  if (tries > 1 || hints.length) return { level, due: dayAfter(today, 1) }
  // Right again on the same day says little about next week.
  if (due !== undefined && due > today) return { level, due }
  const next = Math.min(level + 1, STEPS.length)
  return { level: next, due: dayAfter(today, STEPS[next - 1]!) }
}

export type Outcome = 'win' | 'loss' | 'draw'

export interface Stats {
  games: number
  bestStreak: number
  versus: Record<Outcome, number>
  /** By topic and country, e.g. "flags:si". */
  tallies: Record<string, Tally>
  /** The kinds of games finished so far. */
  quizzes: Quiz[]
  /** Daily challenges finished, and how many of them on a later day. */
  dailies: number
  late: number
}

export const NO_STATS: Stats = { games: 0, bestStreak: 0, versus: { win: 0, loss: 0, draw: 0 }, tallies: {}, quizzes: [], dailies: 0, late: 0 }

/** After the last question of a game. */
export const addGame = (stats: Stats, { id, daily, setup: { quiz } }: Pick<Game, 'id' | 'daily' | 'setup'>): Stats => ({
  ...stats,
  games: stats.games + 1,
  quizzes: stats.quizzes.includes(quiz) ? stats.quizzes : [...stats.quizzes, quiz],
  dailies: stats.dailies + (daily ? 1 : 0),
  late: stats.late + (daily && isLate(id) ? 1 : 0),
})

export const tallyOf = (stats: Stats, topic: Topic, code: string): Tally | undefined => stats.tallies[`${topic}:${code}`]

/** Mixed games ask about several topics, so each result comes with its own. */
export function addResults(
  stats: Stats,
  results: (Result & { topic: Topic })[],
  bestStreak: number,
  today = dayOf(new Date()),
): Stats {
  const tallies = { ...stats.tallies }
  for (const result of results) {
    const { topic, code, correct } = result
    const old = tallies[`${topic}:${code}`] ?? { right: 0, wrong: 0, known: false }
    tallies[`${topic}:${code}`] = {
      right: old.right + (correct ? 1 : 0),
      wrong: old.wrong + (correct ? 0 : 1),
      known: correct,
      ...schedule(old, result, today),
    }
  }
  return { ...stats, tallies, bestStreak: Math.max(stats.bestStreak, bestStreak) }
}

export function totals(stats: Stats): { right: number; asked: number } {
  let right = 0
  let asked = 0
  for (const tally of Object.values(stats.tallies)) {
    right += tally.right
    asked += tally.right + tally.wrong
  }
  return { right, asked }
}

/** Countries missed at least once, the lowest share of right answers first. */
export function hardest(stats: Stats, topic: Topic, places: readonly Country[], count: number): string[] {
  return places
    .map(({ code }) => ({ code, tally: tallyOf(stats, topic, code) }))
    .filter((item): item is { code: string; tally: Tally } => (item.tally?.wrong ?? 0) > 0)
    .sort((a, b) => {
      const share = ({ tally }: { tally: Tally }) => tally.right / (tally.right + tally.wrong)
      return share(a) - share(b) || b.tally.wrong - a.tally.wrong
    })
    .slice(0, count)
    .map(({ code }) => code)
}
