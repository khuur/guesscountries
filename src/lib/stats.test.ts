import { expect, it } from 'vitest'
import type { Result } from './game'
import { learnDeck } from './learn'
import type { Topic } from './question'
import { DEFAULT_SETUP } from './setup'
import { addResults, hardest, NO_STATS, tallyOf, totals } from './stats'

const result = (code: string, correct: boolean, topic: Topic = 'flags'): Result & { topic: Topic } => ({ topic, code, correct, points: 0, exact: true, tries: 1, hints: [] })

it('counts answers by quiz and country', () => {
  let stats = addResults(NO_STATS, [result('si', false), result('hr', true), result('it', false)], 1)
  stats = addResults(stats, [result('si', true)], 4)
  stats = addResults(stats, [result('jp', false, 'capitals')], 0)

  expect(tallyOf(stats, 'flags', 'si')).toEqual({ right: 1, wrong: 1, known: true })
  expect(tallyOf(stats, 'capitals', 'si')).toBeUndefined()
  expect(totals(stats)).toEqual({ right: 2, asked: 5 })
  expect(stats.bestStreak).toBe(4)
  expect(hardest(stats, 'flags', ['europe'], 5)).toEqual(['it', 'si'])
  expect(hardest(stats, 'capitals', ['europe'], 5)).toEqual([])
  expect(hardest(stats, 'capitals', ['europe', 'asia'], 5)).toEqual(['jp'])
  expect(NO_STATS.tallies).toEqual({})
})

it('chooses what to learn', () => {
  const stats = addResults(NO_STATS, [result('si', true), result('hr', false), result('it', false), result('it', true)], 1)
  const deck = learnDeck(stats, DEFAULT_SETUP, 47)
  // Always right, so there is nothing to learn.
  expect(deck).not.toContain('si')
  expect(deck.slice(0, 2)).toEqual(['hr', 'it'])
  expect(deck).toHaveLength(46)
  expect(learnDeck(stats, { ...DEFAULT_SETUP, quiz: 'mixed' })).toEqual([])
})
