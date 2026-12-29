import { describe, expect, it } from 'vitest'
import { countryByCode } from '../data/countries'
import { challengeLink, readChallenge } from './challenge'
import { knockoutEvery, newDeck } from './deck'
import { bearing, kilometres, warmth } from './distance'
import {
  BET_MS,
  DISTANCE_TRIES,
  isBetting,
  piecesShown,
  reducer,
  worth,
  type Action,
  type Game,
} from './game'
import { inRightOrder, numberOf, questionOf } from './question'
import { areNeighbours, wayBetween } from './route'
import { DEFAULT_SETUP, withQuiz, type Setup } from './setup'
import { NO_STATS } from './stats'
import { merge } from './transfer'
import { gridOf, openingOrder, PIECES } from './veil'

function play(setup: Partial<Setup>, deck: string[], actions: Action[] = []): Game {
  const chosen: Setup = { ...DEFAULT_SETUP, ...setup }
  const start: Action = { type: 'start', id: 'test', setup: chosen, deck, bestKey: null, bestBefore: 0 }
  return [start, ...actions].reduce<Game | null>(reducer, null)!
}
const more = (game: Game, ...actions: Action[]): Game => actions.reduce<Game | null>(reducer, game)!
const guess = (text: string): Action => ({ type: 'guess', text })
const tick = (ms: number): Action => ({ type: 'tick', ms })
const next: Action = { type: 'next' }
const friends = { rules: 'versus' } as const

describe('a flag bit by bit', () => {
  const question = questionOf({ ...DEFAULT_SETUP, quiz: 'reveal' }, ['si'], 0)

  it('opens every square once, in the same order for everybody', () => {
    const turns = openingOrder('si')
    expect(turns.toSorted((a, b) => a - b)).toEqual([...Array(PIECES).keys()])
    expect(openingOrder('si')).toEqual(turns)
    // A square flag has a few squares less, and still opens from the first step to the last.
    expect(gridOf(4 / 3)).toEqual({ columns: 20, rows: 15 })
    expect(gridOf(1)).toEqual({ columns: 17, rows: 17 })
    for (const ratio of [1, 394 / 480]) {
      const steps = openingOrder('ch', ratio)
      expect(Math.min(...steps)).toBe(0)
      expect(Math.max(...steps)).toBeLessThan(PIECES)
      expect(Math.max(...steps)).toBeGreaterThan(PIECES * 0.97)
    }
    expect(openingOrder('sk')).not.toEqual(turns)
  })

  it('opens more squares and is worth less as time goes by', () => {
    const game = play({ quiz: 'reveal' }, ['si'])
    expect(piecesShown(game, question)).toBe(1)
    expect(worth(game, question)).toBe(100)
    const soon = more(game, tick(4_000))
    const later = more(soon, tick(8_000))
    // Half of the time, but less than half of the flag.
    expect(piecesShown(later, question)).toBe(122)
    expect(piecesShown(soon, question)).toBeLessThan(122 / 3)
    expect(worth(later, question)).toBe(78)
    expect(more(later, guess('Slovenia')).score).toBe(78)
    // Alone there is no hurry: the whole flag stays.
    const end = more(game, tick(600_000))
    expect(end.phase).toBe('asking')
    expect(piecesShown(end, question)).toBe(PIECES)
    expect(worth(end, question)).toBe(45)
  })
})

describe('putting in order', () => {
  const setup = { quiz: 'order' } as const
  const question = questionOf({ ...DEFAULT_SETUP, ...setup }, ['si'], 0)
  const right = inRightOrder(question)

  it('asks for five that are clearly different', () => {
    expect(new Set(question.options).size).toBe(5)
    expect(question.options).toContain('si')
    const sizes = right.map((code) => numberOf(code, question.measure!))
    sizes.slice(1).forEach((size, i) => expect(sizes[i]! / size).toBeGreaterThanOrEqual(1.2))
  })

  it('gives all points for the right order and a part for some right places', () => {
    expect(play(setup, ['si'], [{ type: 'order', codes: right }]).results[0]).toMatchObject({ correct: true, points: 100 })
    const [a, b, ...rest] = right as [string, string, ...string[]]
    const swapped = play(setup, ['si'], [{ type: 'order', codes: [b, a, ...rest] }])
    expect(swapped.results[0]).toMatchObject({ correct: false, points: 60 })
    expect(play(setup, ['si'], [{ type: 'order', codes: right.slice(1) }]).phase).toBe('asking')
    expect(play({ ...setup, rules: 'survival' }, ['si'], [{ type: 'order', codes: [b, a, ...rest] }]).lives).toBe(2)
  })
})

describe('hot or cold', () => {
  it('measures the way between two countries', () => {
    expect(kilometres('si', 'si')).toBe(0)
    expect(kilometres('si', 'hr')).toBeLessThan(250)
    expect(kilometres('si', 'nz')).toBeGreaterThan(17_000)
    expect(kilometres('fr', 'de')).toBe(kilometres('de', 'fr'))
    // Norway is to the north, Portugal to the west.
    const north = bearing('it', 'no')
    expect(north < 25 || north > 335).toBe(true)
    expect(bearing('it', 'pt')).toBeGreaterThan(250)
    expect(bearing('it', 'pt')).toBeLessThan(300)
    expect(warmth(0)).toBe(1)
    expect(warmth(100)).toBeGreaterThan(warmth(2_000))
  })

  it('allows eight guesses, also with one try or three lives', () => {
    const wrong = ['France', 'Spain', 'Italy', 'Germany', 'Poland', 'Norway', 'Sweden', 'Finland'].map(guess)
    expect(wrong).toHaveLength(DISTANCE_TRIES)
    const game = play({ quiz: 'distance', ...friends, tries: 1 }, ['si'], wrong.slice(1))
    expect(game.phase).toBe('asking')
    expect(more(game, wrong[0]!).results).toMatchObject([{ correct: false }])
    expect(more(game, guess('Slovenija')).results).toMatchObject([{ correct: true, tries: 8 }])
    expect(play({ quiz: 'distance', rules: 'survival' }, ['si'], wrong.slice(1)).lives).toBe(3)
    expect(play({ quiz: 'distance', rules: 'survival' }, ['si'], wrong).lives).toBe(2)
  })
})

describe('travelling by land', () => {
  const setup = { quiz: 'route', regions: ['europe'] } as const
  // The destination depends on the deck, so the trip is found and not written down.
  const question = questionOf({ ...DEFAULT_SETUP, quiz: 'route' }, ['pt'], 0)
  const way = wayBetween('pt', question.target!)
  const names = way.map((code) => countryByCode(code).name.en)

  it('finds a shortest way', () => {
    expect(wayBetween('pt', 'fr')).toEqual(['es'])
    expect(wayBetween('si', 'hr')).toEqual([])
    expect(way.length).toBeGreaterThanOrEqual(2)
    const all = ['pt', ...way, question.target!]
    all.slice(1).forEach((code, i) => expect(areNeighbours(all[i]!, code)).toBe(true))
  })

  it('goes from neighbour to neighbour until it gets there', () => {
    const game = play({ ...setup, regions: ['europe'] }, ['pt'], names.map(guess))
    expect(game.found).toEqual(way)
    expect(game.results).toMatchObject([{ correct: true, points: 100 }])
    const lost = play({ ...setup, regions: ['europe'] }, ['pt'], [guess('Germany')])
    expect(lost).toMatchObject({ found: [], wrongGuesses: ['de'], feedback: { kind: 'wrong' } })
  })

  it('can go back, and a detour costs points', () => {
    const start = play({ ...setup, regions: ['europe'] }, ['pt'], [guess(names[0]!)])
    expect(more(start, guess('Portugal'))).toMatchObject({ found: [], feedback: { kind: 'back' } })
    expect(more(start, { type: 'hint', kind: 'one' }).found.length + Number(way.length === 2)).toBeGreaterThanOrEqual(2)
    const longer = { ...start, found: [...way, ...way].slice(0, way.length + 2) }
    expect(worth(longer, question)).toBe(80)
  })
})

describe('bets', () => {
  const setup = { ...friends, style: 'bet' } as const

  it('come before the question, and are won or lost with it', () => {
    const game = play(setup, ['si', 'hr'])
    expect(isBetting(game)).toBe(true)
    // Nothing can be answered yet.
    expect(more(game, guess('Slovenia')).phase).toBe('asking')
    const asked = more(game, tick(2_000), { type: 'bet', bet: 100 })
    expect(isBetting(asked)).toBe(false)
    expect(asked.questionMs).toBe(0)
    const won = more(asked, guess('Slovenia'))
    expect(won.score).toBe(100 + 60 + 100)
    const lost = more(won, next, { type: 'bet', bet: 50 }, { type: 'skip' })
    expect(lost.results[1]!.points).toBe(-50)
    expect(lost.score).toBe(210)
  })

  it('never take more than there is, and are nothing without an answer', () => {
    expect(play(setup, ['si'], [{ type: 'bet', bet: 100 }, { type: 'skip' }])).toMatchObject({ score: 0, results: [{ points: 0 }] })
    const late = play(setup, ['si'], [tick(BET_MS)])
    expect(isBetting(late)).toBe(false)
    expect(more(late, { type: 'skip' }).score).toBe(0)
  })

  it('can be changed until the time is up when all get the question together', () => {
    const game = play({ ...setup, screen: true }, ['si'], [{ type: 'bet', bet: 100 }, { type: 'bet', bet: 50 }])
    expect(isBetting(game)).toBe(true)
    expect(game.bet).toBe(50)
    expect(isBetting(more(game, tick(BET_MS)))).toBe(false)
  })
})

describe('when the server decides', () => {
  const setup = { ...friends, style: 'buzzer' } as const

  it('takes back a right answer that came second', () => {
    const game = play(setup, ['si', 'hr'], [guess('Slovenia')])
    const back = more(game, { type: 'beaten', index: 0 })
    expect(back).toMatchObject({ score: 0, streak: 0, results: [{ correct: false, points: 0, beaten: true }] })
    // Only for the question it is about.
    expect(more(game, { type: 'beaten', index: 1 })).toBe(game)
  })

  it('catches up with the others', () => {
    const game = play(setup, ['si', 'hr', 'it'])
    expect(more(game, { type: 'goto', index: 2 })).toMatchObject({ index: 2, phase: 'asking' })
    expect(more(game, { type: 'goto', index: 2 }).results).toHaveLength(2)
    expect(more(game, { type: 'goto', index: 3 })).toMatchObject({ phase: 'over' })
    expect(more(game, { type: 'finish' })).toMatchObject({ phase: 'over', results: [] })
  })
})

describe('decks', () => {
  it('are the same for the same seed, and long enough for a knockout', () => {
    expect(newDeck(DEFAULT_SETUP, { seed: 'a' })).toEqual(newDeck(DEFAULT_SETUP, { seed: 'a' }))
    expect(newDeck(DEFAULT_SETUP, { seed: 'a' })).not.toEqual(newDeck(DEFAULT_SETUP, { seed: 'b' }))
    const knockout: Setup = { ...DEFAULT_SETUP, ...friends, style: 'knockout' }
    expect(knockoutEvery(3)).toBe(5)
    expect(newDeck(knockout, { players: 3 })).toHaveLength(10)
    expect(newDeck(knockout, { players: 10 })).toHaveLength(27)
  })

  it('are shorter for slow games', () => {
    expect(withQuiz(DEFAULT_SETUP, 'route').length).toBe(5)
    expect(withQuiz(withQuiz(DEFAULT_SETUP, 'route'), 'flags').length).toBe(10)
    expect(withQuiz({ ...DEFAULT_SETUP, length: 20 }, 'distance').length).toBe(20)
  })
})

describe('challenges', () => {
  const seed = 'k3j5h2'
  const game: Game = {
    ...play({}, newDeck(DEFAULT_SETUP, { seed }), [guess('nothing like it'), { type: 'skip' }]),
    ...{ bestKey: 'flags-europe-classic-10', seed, score: 1234 },
  }
  const link = challengeLink(game, 'Žiga 🦊', 'https://example.com')!

  it('fit into a link', () => {
    expect(link).toMatch(/^https:\/\/example\.com\/\?challenge=[\w-]+$/)
    expect(readChallenge(new URL(link).search)).toEqual({
      setup: DEFAULT_SETUP,
      seed,
      rival: { name: 'Žiga 🦊', score: 1234, right: 0, total: 1 },
    })
  })

  it('are not for practice, and say when they no longer work', () => {
    expect(challengeLink({ ...game, seed: null }, 'Ana', '')).toBeNull()
    expect(challengeLink({ ...game, bestKey: null }, 'Ana', '')).toBeNull()
    expect(readChallenge('?join=fox')).toBeNull()
    expect(readChallenge('?challenge=abc')).toBe('broken')
    expect(readChallenge(new URL(link).search.slice(0, -4))).toBe('broken')
    const other = btoa(JSON.stringify(['Ana', 'flags-europe-classic-10', seed, 5, 1, 2, 123]))
    expect(readChallenge(`?challenge=${other}`)).toBe('broken')
  })
})

describe('statistics from another device', () => {
  const tally = (right: number, wrong: number) => ({ right, wrong, known: true })
  const mine = { stats: { ...NO_STATS, games: 3, tallies: { 'flags:si': tally(5, 0), 'flags:hr': tally(1, 0) } }, bests: { a: 5 }, badges: ['daily'], daily: null }
  const theirs = {
    stats: { games: 7, bestStreak: 4, dailies: 3, late: -2, quizzes: ['route', 'flags', 'nonsense'], versus: { win: 2 }, tallies: { 'flags:si': tally(1, 1), 'flags:hr': { ...tally(3, 1), level: 2, due: '2027-01-05' }, 'flags:it': tally(1, 0) } },
    bests: { a: 3, b: 9 },
    badges: ['win', 'nonsense'],
  }

  it('are added to those that are here, and twice is the same as once', () => {
    const both = merge(mine, theirs)
    expect(both.stats).toMatchObject({ games: 7, bestStreak: 4, dailies: 3, late: 0, versus: { win: 2, loss: 0 } })
    expect(both.stats.tallies['flags:si']).toEqual(tally(5, 0))
    expect(both.stats.tallies['flags:hr']).toEqual({ ...tally(3, 1), level: 2, due: '2027-01-05' })
    expect(both.stats.tallies['flags:it']).toEqual(tally(1, 0))
    expect(both.stats.quizzes.toSorted()).toEqual(['flags', 'route'])
    expect(both.bests).toEqual({ a: 5, b: 9 })
    expect(both.badges).toEqual(['daily', 'win'])
    expect(merge(both, theirs)).toEqual(both)
  })

  it('are left out when they make no sense', () => {
    for (const nonsense of [null, 7, [], {}, { stats: 1, bests: [], badges: {}, daily: 'x' }]) expect(merge(mine, nonsense)).toEqual(mine)
    const odd = { stats: { games: -1, tallies: { 'flags:si': { right: '9' }, '<b>': tally(9, 9), 'flags:de': { right: 1.5 } } }, bests: { a: 'x' } }
    expect(merge(mine, odd)).toEqual(mine)
  })
})
