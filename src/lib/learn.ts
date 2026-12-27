import { shuffle } from './random'
import { poolOf } from './deck'
import type { Topic } from './question'
import type { Setup } from './setup'
import { tallyOf, type Stats, type Tally } from './stats'

export const LEARN_LENGTH = 10

/** What the statistics of a quiz are kept under. Null when one round has questions about several things. */
export function topicOf({ quiz }: Pick<Setup, 'quiz'>): Topic | null {
  if (quiz === 'mixed') return null
  return quiz === 'lookalikes' ? 'flags' : quiz
}

/** Higher for countries that need more practice. Those that were always right don't need any. */
function weakness(tally: Tally | undefined): number {
  if (!tally) return 1
  if (!tally.wrong) return 0
  return 1 + tally.wrong / (tally.right + tally.wrong) + (tally.known ? 0 : 1)
}

/** The countries this player should learn next: missed ones first, then those they never had. */
export function learnDeck(stats: Stats, setup: Setup, count = LEARN_LENGTH): string[] {
  const topic = topicOf(setup)
  if (!topic) return []
  return shuffle(poolOf(setup))
    .map(({ code }) => ({ code, weight: weakness(tallyOf(stats, topic, code)) }))
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, count)
    .map(({ code }) => code)
}
