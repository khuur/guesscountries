import { dayOf } from './daily'
import { poolOf } from './deck'
import type { Topic } from './question'
import { shuffle } from './random'
import type { Setup } from './setup'
import { tallyOf, type Stats, type Tally } from './stats'

export const LEARN_LENGTH = 10

/** What the statistics of a quiz are kept under. Null when one round has questions about several things. */
export function topicOf({ quiz }: Pick<Setup, 'quiz'>): Topic | null {
  if (quiz === 'mixed') return null
  return quiz === 'lookalikes' || quiz === 'reveal' ? 'flags' : quiz
}

/** In these each question is about several countries, so there is no single one to learn. */
export const canLearn = (setup: Pick<Setup, 'quiz'>): boolean =>
  !['mixed', 'bigger', 'order', 'route', 'distance'].includes(setup.quiz)

const isDue = (tally: Tally, today: string) => (tally.due === undefined ? !tally.known : tally.due <= today)

/** Higher for what needs practice most. Nothing for what was known and is not due yet. */
function weightOf(tally: Tally | undefined, today: string): number {
  if (!tally) return 1
  if (isDue(tally, today)) return 2 + tally.wrong / (tally.right + tally.wrong) + (tally.known ? 0 : 1)
  // Known before there were days to come back.
  return tally.due === undefined ? 0.5 : 0
}

/** What this player should learn next: first what was missed or is due today, then what they never had. */
export function learnDeck(stats: Stats, setup: Setup, count = LEARN_LENGTH, today = dayOf(new Date())): string[] {
  const topic = topicOf(setup)
  if (!topic) return []
  return shuffle(poolOf(setup))
    .map(({ code }) => ({ code, weight: weightOf(tallyOf(stats, topic, code), today) }))
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, count)
    .map(({ code }) => code)
}

/** How many are waiting to be repeated today. */
export function dueCount(stats: Stats, setup: Setup, today = dayOf(new Date())): number {
  const topic = topicOf(setup)
  if (!topic) return 0
  return poolOf(setup).filter(({ code }) => {
    const tally = tallyOf(stats, topic, code)
    return tally !== undefined && isDue(tally, today)
  }).length
}
