import { describe, expect, it } from 'vitest'
import { COUNTRIES, countryByCode } from '../data/countries'
import { newDeck, shuffle } from './deck'
import {
  capitalGivesItAway,
  choices,
  hintKinds,
  letterPattern,
  QUESTION_MS,
  reducer,
  START_MS,
  type Action,
  type Game,
} from './game'
import { ANSWERS, bestKey, DEFAULT_SETUP, LENGTHS, QUIZZES, REGIONS, RULES, type Setup } from './setup'

function play(setup: Partial<Setup>, deck: string[], actions: Action[]): Game {
  const start: Action = {
    type: 'start',
    id: 'test',
    setup: { ...DEFAULT_SETUP, ...setup },
    deck,
    bestKey: null,
    bestBefore: 0,
  }
  return [start, ...actions].reduce<Game | null>(reducer, null)!
}
const guess = (text: string): Action => ({ type: 'guess', text })
const pin = (code: string): Action => ({ type: 'pin', code })
const tick = (ms: number): Action => ({ type: 'tick', ms })
const next: Action = { type: 'next' }
const skip: Action = { type: 'skip' }

describe('scoring', () => {
  it('adds the streak multiplier', () => {
    const game = play({}, ['si', 'hr'], [guess('Slovenija'), next, guess('Croatia')])
    expect(game.score).toBe(100 + 110)
    expect(game.bestStreak).toBe(2)
  })

  it('subtracts hints once and wrong guesses', () => {
    const fact: Action = { type: 'hint', kind: 'fact' }
    expect(play({}, ['si'], [fact, fact, guess('Slovakia'), guess('Slovenia')]).score).toBe(70)
  })

  it('never goes below the minimum', () => {
    const hints = hintKinds(DEFAULT_SETUP).map((kind): Action => ({ type: 'hint', kind }))
    expect(play({}, ['si'], [...hints, guess('Slovenia')]).score).toBe(10)
  })
})

describe('points', () => {
  it('reveals the answer after three wrong countries', () => {
    const game = play({}, ['si', 'hr'], [guess('Italy'), guess('France'), guess('Spain')])
    expect(game.phase).toBe('revealed')
    expect(game.results).toMatchObject([{ code: 'si', correct: false }])
  })

  it('does not count unknown or repeated guesses', () => {
    const game = play({}, ['si'], [guess('Italy'), guess('Italija'), guess('qwerty'), guess('qwerty')])
    expect(game.wrongGuesses).toEqual(['it'])
    expect(game.phase).toBe('asking')
  })

  it('ends after the last question', () => {
    expect(play({}, ['si'], [guess('Slovenia'), next]).phase).toBe('over')
  })
})

describe('capitals', () => {
  it('takes the capital, not the country', () => {
    const game = play({ quiz: 'capitals' }, ['at'], [guess('Austria')])
    expect(game.feedback).toEqual({ kind: 'unknown' })
    expect(reducer(game, guess('Dunaj'))).toMatchObject({ score: 100, phase: 'revealed' })
  })

  it('names the country a wrong capital belongs to', () => {
    const game = play({ quiz: 'capitals' }, ['at'], [guess('Berlin')])
    expect(game.feedback).toMatchObject({ kind: 'wrong', country: { code: 'de' } })
  })
})

describe('pin on the map', () => {
  it('scores the right country', () => {
    expect(play({ answer: 'pin' }, ['si'], [pin('hr'), pin('si')])).toMatchObject({ score: 90, phase: 'revealed' })
  })

  it('reveals the answer after three wrong pins', () => {
    const game = play({ answer: 'pin' }, ['si'], [pin('hr'), pin('at'), pin('it')])
    expect(game.results).toMatchObject([{ code: 'si', correct: false }])
  })
})

describe('three lives', () => {
  it('ends when the lives are gone', () => {
    const game = play({ rules: 'survival' }, ['si', 'hr', 'it'], [guess('Italy'), skip, next, guess('Spain')])
    expect(game.lives).toBe(0)
    expect(game.phase).toBe('revealed')
    expect(reducer(game, next)!.phase).toBe('over')
  })
})

describe('time attack', () => {
  const time = { rules: 'time' } as const
  it('adds time for an answer and takes it for a skip', () => {
    expect(play(time, ['si', 'hr'], [guess('Slovenia')]).timeLeft).toBe(START_MS + 4000)
    expect(play(time, ['si', 'hr'], [skip]).timeLeft).toBe(START_MS - 5000)
  })

  it('ends when time is up and lists the open question as missed', () => {
    const game = play(time, ['si', 'hr'], [tick(START_MS)])
    expect(game.phase).toBe('over')
    expect(game.results).toMatchObject([{ code: 'si', correct: false }])
  })

  it('gives a bonus for the seconds left', () => {
    const game = play(time, ['si'], [guess('Slovenia'), next])
    expect(game.timeBonus).toBe(640)
    expect(game.score).toBe(740)
  })
})

describe('1 v 1', () => {
  const versus = { rules: 'versus' } as const
  it('gives more points for a faster answer', () => {
    expect(play(versus, ['si'], [guess('Slovenia')]).score).toBe(160)
    expect(play(versus, ['si'], [tick(QUESTION_MS / 2), guess('Slovenia')]).score).toBe(130)
  })

  it('has a new clock for each question', () => {
    const game = play(versus, ['si', 'hr'], [tick(QUESTION_MS)])
    expect(game).toMatchObject({ phase: 'revealed', results: [{ code: 'si', correct: false }] })
    expect(reducer(game, next)).toMatchObject({ phase: 'asking', questionMs: 0, index: 1 })
  })
})

describe('helpers', () => {
  it('blocks the capital hint only where it is the answer', () => {
    const blocked = COUNTRIES.filter(capitalGivesItAway).map((c) => c.code)
    expect(blocked.sort()).toEqual(['ad', 'kw', 'lu', 'mc', 'sg', 'sm', 'va'])
    expect(play({}, ['sm'], [{ type: 'hint', kind: 'capital' }]).hints).toEqual([])
  })

  it('shows first letters and lengths', () => {
    expect(letterPattern(countryByCode('sm').name.en)).toEqual(['S__', 'M_____'])
  })

  it('offers three different countries, the right one among them', () => {
    for (const country of COUNTRIES) {
      const options = choices(country)
      expect(new Set(options).size).toBe(3)
      expect(options).toContain(country)
    }
  })

  it('makes decks of the chosen region and length', () => {
    const asia = newDeck({ ...DEFAULT_SETUP, region: 'asia', length: 20 })
    expect(asia).toHaveLength(20)
    expect(asia.every((code) => countryByCode(code).continent === 'asia')).toBe(true)
    expect(newDeck({ ...DEFAULT_SETUP, region: 'all', rules: 'survival' })).toHaveLength(COUNTRIES.length)
    expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4])
  })

  it('keeps best scores of different setups apart', () => {
    const keys = QUIZZES.flatMap((quiz) =>
      REGIONS.flatMap((region) =>
        ANSWERS.flatMap((answer) =>
          RULES.flatMap((rules) => LENGTHS.map((length) => bestKey({ quiz, region, answer, rules, length }))),
        ),
      ),
    )
    // Four kinds of game: two with three lengths each, two where the length doesn't matter.
    expect(new Set(keys).size).toBe(2 * 3 * 2 * (3 + 3 + 1 + 1))
    // Scores saved by the first version still count.
    expect(bestKey(DEFAULT_SETUP)).toBe('flags-europe-classic-10')
    expect(bestKey({ ...DEFAULT_SETUP, answer: 'pin' })).toBe('flags-europe-map-10')
  })
})
