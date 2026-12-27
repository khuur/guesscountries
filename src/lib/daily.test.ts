import { expect, it } from 'vitest'
import { countryByCode } from '../data/countries'
import { earned } from './badges'
import { checkDaily, DAILY_SETUP, dailyDeck, dayBefore, saveDay, squares } from './daily'
import { reducer, type Action, type Game } from './game'
import { DEFAULT_SETUP } from './setup'
import { NO_STATS } from './stats'

const day = '2027-01-01'
const start: Action = { type: 'start', id: 'd', setup: DAILY_SETUP, deck: dailyDeck(day), bestKey: null, bestBefore: 0, daily: day }
const solve = (game: Game | null, by: 'name' | 'skip' = 'name'): Game => {
  const text = by === 'skip' ? 'skip' : countryByCode(game!.deck[game!.index]!).name.en
  return reducer(reducer(game, { type: 'guess', text }), { type: 'next' })!
}

it('gives everybody the same ten flags, and others the next day', () => {
  expect(dailyDeck(day)).toHaveLength(10)
  expect(new Set(dailyDeck(day)).size).toBe(10)
  expect(dailyDeck(day)).toEqual(dailyDeck(day))
  expect(dailyDeck(day)).not.toEqual(dailyDeck('2027-01-02'))
  expect(dayBefore(day)).toBe('2026-12-31')
})

it('counts the days in a row', () => {
  let game = reducer(null, start)!
  const before = { date: '2026-12-31', game, run: 3, finished: '2026-12-31' }
  expect(saveDay(before, game)).toMatchObject({ date: day, run: 3, finished: '2026-12-31' })
  for (let i = 0; i < 10; i++) game = solve(game, i === 1 ? 'skip' : 'name')
  expect(game.phase).toBe('over')
  expect(saveDay(before, game)).toMatchObject({ run: 4, finished: day })
  // Opening the result again is not another day.
  expect(saveDay(saveDay(before, game), game)).toMatchObject({ run: 4 })
  expect(saveDay({ ...before, finished: '2026-12-29' }, game)).toMatchObject({ run: 1 })
  expect(squares(game.results)).toBe('🟩🟥🟩🟩🟩🟩🟩🟩🟩🟩')
})

it('goes on with a saved game, but not with a broken one', () => {
  const game = solve(reducer(null, start))
  const saved = JSON.parse(JSON.stringify(saveDay(null, game)))
  expect(checkDaily(saved)!.game).toEqual({ ...game, resumed: 1 })
  for (const broken of [null, 5, {}, { ...saved, game: {} }, { ...saved, game: { ...game, deck: ['si'] } }]) {
    expect(checkDaily(broken)).toBeNull()
  }
})

it('gives badges', () => {
  expect(earned({ stats: NO_STATS, game: null, run: 0 })).toEqual([])
  expect(earned({ stats: { ...NO_STATS, bestStreak: 12, versus: { win: 1, loss: 0, draw: 0 } }, game: null, run: 7 })).toEqual([
    'streak10', 'win', 'daily', 'daily7',
  ])
  const setup = { ...DEFAULT_SETUP, regions: ['southAmerica' as const], length: 'all' as const }
  const deck = ['ar', 'bo', 'br', 'cl', 'co', 'ec', 'gy', 'py', 'pe', 'sr', 'uy', 've']
  const play = (first: 'name' | 'skip') => {
    let game = reducer(null, { type: 'start', id: 's', setup, deck, bestKey: null, bestBefore: 0 })!
    for (let i = 0; i < deck.length; i++) game = solve(game, i ? 'name' : first)
    return earned({ stats: NO_STATS, game, run: 0 })
  }
  expect(play('name')).toEqual(['southAmerica'])
  expect(play('skip')).toEqual([])
})
