import { expect, it } from 'vitest'
import { countryByCode } from '../data/countries'
import { BADGES, earned, nearest, progressOf } from './badges'
import { ARCHIVE_DAYS, archiveDays, checkArchive, checkDaily, DAILY_SETUP, dailyDeck, dailyId, dayAfter, dayBefore, isLate, ROUNDS_FROM, saveDay, squares } from './daily'
import { reducer, type Action, type Game } from './game'
import { DEFAULT_SETUP } from './setup'
import { addGame, NO_STATS } from './stats'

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

it('shows every country once before any comes again, and none twice in a week', () => {
  const days = Array.from({ length: 400 }, (_, i) => dailyDeck(dayAfter(ROUNDS_FROM, i)))
  // 197 countries: the first 19 days of a round have 190 different flags.
  expect(new Set(days.slice(0, 19).flat()).size).toBe(190)
  // Any week, also across two rounds and from the old days on, has 70 different flags.
  const withOld = [dailyDeck(dayAfter(ROUNDS_FROM, -1)), ...days]
  for (let first = 0; first + 7 <= withOld.length; first++) {
    expect(new Set(withOld.slice(first, first + 7).flat()).size).toBe(70)
  }
  expect(dailyDeck(dayAfter(ROUNDS_FROM, -1))).toEqual(dailyDeck(dayAfter(ROUNDS_FROM, -1)))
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
    'streak10', 'daily', 'daily7', 'friends', 'win',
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

it('keeps the challenges of the last weeks', () => {
  const days = archiveDays(day)
  expect(days).toHaveLength(ARCHIVE_DAYS + 1)
  expect(days.slice(0, 2)).toEqual([day, '2026-12-31'])
  const game = solve(reducer(null, start))
  const saved = JSON.parse(JSON.stringify({ [day]: game, [days.at(-1)!]: game, [dayAfter(day, -ARCHIVE_DAYS - 1)]: game, [dayAfter(day, 1)]: game, '2026-12-30': { deck: 1 }, x: null }))
  expect(Object.keys(checkArchive(saved, day))).toEqual([day, days.at(-1)])
  expect(checkArchive(saved, day)[day]).toEqual({ ...game, resumed: 1 })
  for (const broken of [null, 5, 'x', []]) expect(checkArchive(broken, day)).toEqual({})
})

it('counts a day played later, but tells it apart', () => {
  const today = dailyId(day, day)
  const missed = dailyId('2026-12-31', day)
  expect([isLate(today), isLate(missed)]).toEqual([false, true])
  const setup = DAILY_SETUP
  const both = addGame(addGame(NO_STATS, { id: today, daily: day, setup }), { id: missed, daily: '2026-12-31', setup })
  expect(both).toMatchObject({ games: 2, dailies: 2, late: 1, quizzes: ['flags'] })
  expect(addGame(NO_STATS, { id: '1', daily: null, setup })).toMatchObject({ games: 1, dailies: 0, late: 0 })
  expect(earned({ stats: both, game: null, run: 0 })).toEqual(['daily', 'late'])
})

it('shows which badges are near', () => {
  expect(new Set(BADGES).size).toBe(BADGES.length)
  const facts = { stats: { ...NO_STATS, games: 9, bestStreak: 12 }, game: null, run: 6, had: ['streak10' as const] }
  const progress = progressOf(facts)
  expect(progress.map(({ badge }) => badge)).not.toContain('streak10')
  expect(progress.find(({ badge }) => badge === 'games50')).toEqual({ badge: 'games50', value: 9, goal: 50 })
  // Not both 10 and 50 games.
  expect(nearest(progress, 3).map(({ badge }) => badge)).toEqual(['games10', 'daily7', 'streak25'])
  expect(nearest(progressOf({ stats: NO_STATS, game: null, run: 0 }), 3)).toEqual([])
})
