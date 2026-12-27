import { countriesIn } from './deck'
import type { Result } from './game'
import type { Continent, Quiz } from './setup'

export interface Tally {
  right: number
  wrong: number
  /** Whether the last answer was right. */
  known: boolean
}

export type Outcome = 'win' | 'loss' | 'draw'

export interface Stats {
  games: number
  bestStreak: number
  versus: Record<Outcome, number>
  /** By quiz and country, e.g. "flags:si". */
  tallies: Record<string, Tally>
}

export const NO_STATS: Stats = { games: 0, bestStreak: 0, versus: { win: 0, loss: 0, draw: 0 }, tallies: {} }

export const tallyOf = (stats: Stats, quiz: Quiz, code: string): Tally | undefined => stats.tallies[`${quiz}:${code}`]

export function addResults(stats: Stats, quiz: Quiz, results: Result[], bestStreak: number): Stats {
  const tallies = { ...stats.tallies }
  for (const { code, correct } of results) {
    const old = tallies[`${quiz}:${code}`] ?? { right: 0, wrong: 0, known: false }
    tallies[`${quiz}:${code}`] = {
      right: old.right + (correct ? 1 : 0),
      wrong: old.wrong + (correct ? 0 : 1),
      known: correct,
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
export function hardest(stats: Stats, quiz: Quiz, regions: readonly Continent[], count: number): string[] {
  return countriesIn(regions)
    .map(({ code }) => ({ code, tally: tallyOf(stats, quiz, code) }))
    .filter((item): item is { code: string; tally: Tally } => (item.tally?.wrong ?? 0) > 0)
    .sort((a, b) => {
      const share = ({ tally }: { tally: Tally }) => tally.right / (tally.right + tally.wrong)
      return share(a) - share(b) || b.tally.wrong - a.tally.wrong
    })
    .slice(0, count)
    .map(({ code }) => code)
}
