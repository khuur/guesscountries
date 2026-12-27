import { expect, it } from 'vitest'
import type { Result } from './game'
import { addResults, hardest, NO_STATS, tallyOf, totals } from './stats'

const result = (code: string, correct: boolean): Result => ({ code, correct, points: 0, exact: true, tries: 1, helped: false })

it('counts answers by quiz and country', () => {
  let stats = addResults(NO_STATS, 'flags', [result('si', false), result('hr', true), result('it', false)], 1)
  stats = addResults(stats, 'flags', [result('si', true)], 4)
  stats = addResults(stats, 'capitals', [result('jp', false)], 0)

  expect(tallyOf(stats, 'flags', 'si')).toEqual({ right: 1, wrong: 1, known: true })
  expect(tallyOf(stats, 'capitals', 'si')).toBeUndefined()
  expect(totals(stats)).toEqual({ right: 2, asked: 5 })
  expect(stats.bestStreak).toBe(4)
  expect(hardest(stats, 'flags', ['europe'], 5)).toEqual(['it', 'si'])
  expect(hardest(stats, 'capitals', ['europe'], 5)).toEqual([])
  expect(hardest(stats, 'capitals', ['europe', 'asia'], 5)).toEqual(['jp'])
  expect(NO_STATS.tallies).toEqual({})
})
