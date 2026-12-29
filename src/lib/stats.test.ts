import { expect, it } from 'vitest'
import { countriesIn } from './deck'
import type { Result } from './game'
import { dueCount, learnDeck } from './learn'
import type { Topic } from './question'
import { DEFAULT_SETUP } from './setup'
import { addResults, hardest, NO_STATS, tallyOf, totals, type Stats } from './stats'

const result = (code: string, correct: boolean, topic: Topic = 'flags'): Result & { topic: Topic } => ({ topic, code, correct, points: 0, exact: true, tries: 1, hints: [] })

it('counts answers by quiz and country', () => {
  let stats = addResults(NO_STATS, [result('si', false), result('hr', true), result('it', false)], 1)
  stats = addResults(stats, [result('si', true)], 4)
  stats = addResults(stats, [result('jp', false, 'capitals')], 0)

  expect(tallyOf(stats, 'flags', 'si')).toMatchObject({ right: 1, wrong: 1, known: true })
  expect(tallyOf(stats, 'capitals', 'si')).toBeUndefined()
  expect(totals(stats)).toEqual({ right: 2, asked: 5 })
  expect(stats.bestStreak).toBe(4)
  expect(hardest(stats, 'flags', countriesIn(['europe']), 5)).toEqual(['it', 'si'])
  expect(hardest(stats, 'capitals', countriesIn(['europe']), 5)).toEqual([])
  expect(hardest(stats, 'capitals', countriesIn(['europe', 'asia']), 5)).toEqual(['jp'])
  expect(NO_STATS.tallies).toEqual({})
})

it('chooses what to learn', () => {
  const monday = '2027-03-01'
  const stats = addResults(
    NO_STATS,
    [result('si', true), result('hr', false), result('it', true), result('it', false)],
    1,
    monday,
  )
  const deck = learnDeck(stats, DEFAULT_SETUP, 47, monday)
  // Known, so it doesn't come back on the same day.
  expect(deck).not.toContain('si')
  expect(deck.slice(0, 2)).toEqual(['hr', 'it'])
  expect(deck).toHaveLength(46)
  expect(dueCount(stats, DEFAULT_SETUP, monday)).toBe(2)
  expect(learnDeck(stats, { ...DEFAULT_SETUP, quiz: 'mixed' })).toEqual([])
})

it('brings back what is known after longer and longer breaks', () => {
  const answer = (stats: Stats, day: string, part: Partial<Result> = {}) =>
    addResults(stats, [{ ...result('si', true), ...part }], 1, day)
  const due = (stats: Stats) => tallyOf(stats, 'flags', 'si')!.due
  let stats = answer(NO_STATS, '2027-02-27')
  expect(due(stats)).toBe('2027-02-28')
  // Again on the same day changes nothing.
  expect(due(answer(stats, '2027-02-27'))).toBe('2027-02-28')
  stats = answer(stats, '2027-02-28')
  expect(due(stats)).toBe('2027-03-03')
  stats = answer(stats, '2027-03-05')
  expect(due(stats)).toBe('2027-03-12')
  // With help it is asked again the next day, and after a mistake from the start.
  expect(due(answer(stats, '2027-03-12', { hints: ['fact'] }))).toBe('2027-03-13')
  stats = answer(stats, '2027-03-12', { correct: false })
  expect(due(stats)).toBe('2027-03-12')
  expect(due(answer(stats, '2027-03-12'))).toBe('2027-03-13')
})
