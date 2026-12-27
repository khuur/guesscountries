import { describe, expect, it } from 'vitest'
import { COUNTRIES, countryByCode } from '../data/countries'
import { capitalGivesItAway, letterPattern, reducer, shuffle, START_MS, type Action, type Game, type Mode } from './game'

function play(mode: Mode, deck: string[], actions: Action[]): Game {
  const start: Action = { type: 'start', mode, deck, bestKey: 'test', bestBefore: 0 }
  return [start, ...actions].reduce<Game | null>(reducer, null)!
}
const guess = (text: string): Action => ({ type: 'guess', text })
const next: Action = { type: 'next' }
const skip: Action = { type: 'skip' }

describe('scoring', () => {
  it('adds the streak multiplier', () => {
    const game = play('classic', ['si', 'hr'], [guess('Slovenija'), next, guess('Croatia')])
    expect(game.score).toBe(100 + 110)
    expect(game.bestStreak).toBe(2)
  })

  it('subtracts hints once and wrong guesses', () => {
    const fact: Action = { type: 'hint', kind: 'fact' }
    expect(play('classic', ['si'], [fact, fact, guess('Slovakia'), guess('Slovenia')]).score).toBe(70)
  })

  it('never goes below the minimum', () => {
    const hints = (['fact', 'neighbours', 'capital', 'letters'] as const).map((kind): Action => ({ type: 'hint', kind }))
    expect(play('classic', ['si'], [...hints, guess('Slovenia')]).score).toBe(10)
  })
})

describe('points mode', () => {
  it('reveals the answer after three wrong countries', () => {
    const game = play('classic', ['si', 'hr'], [guess('Italy'), guess('France'), guess('Spain')])
    expect(game.phase).toBe('revealed')
    expect(game.results).toMatchObject([{ code: 'si', correct: false }])
  })

  it('does not count unknown or repeated guesses', () => {
    const game = play('classic', ['si'], [guess('Italy'), guess('Italija'), guess('qwerty'), guess('qwerty')])
    expect(game.wrongGuesses).toEqual(['it'])
    expect(game.phase).toBe('asking')
  })

  it('ends after the last flag', () => {
    expect(play('classic', ['si'], [guess('Slovenia'), next]).phase).toBe('over')
  })
})

describe('pin on the map', () => {
  const pin = (code: string): Action => ({ type: 'pin', code })

  it('scores the right country', () => {
    expect(play('map', ['si'], [pin('hr'), pin('si')])).toMatchObject({ score: 90, phase: 'revealed' })
  })

  it('reveals the answer after three wrong pins', () => {
    const game = play('map', ['si'], [pin('hr'), pin('at'), pin('it')])
    expect(game.results).toMatchObject([{ code: 'si', correct: false }])
  })
})

describe('three lives', () => {
  it('ends when the lives are gone', () => {
    const game = play('survival', ['si', 'hr', 'it'], [guess('Italy'), skip, next, guess('Spain')])
    expect(game.lives).toBe(0)
    expect(game.phase).toBe('revealed')
    expect(reducer(game, next)!.phase).toBe('over')
  })
})

describe('time attack', () => {
  it('adds time for an answer and takes it for a skip', () => {
    expect(play('time', ['si', 'hr'], [guess('Slovenia')]).timeLeft).toBe(START_MS + 4000)
    expect(play('time', ['si', 'hr'], [skip]).timeLeft).toBe(START_MS - 5000)
  })

  it('ends when time is up and lists the open flag as missed', () => {
    const game = play('time', ['si', 'hr'], [{ type: 'tick', ms: START_MS }])
    expect(game.phase).toBe('over')
    expect(game.results).toMatchObject([{ code: 'si', correct: false }])
  })

  it('gives a bonus for the seconds left', () => {
    const game = play('time', ['si'], [guess('Slovenia'), next])
    expect(game.timeBonus).toBe(640)
    expect(game.score).toBe(740)
  })
})

describe('helpers', () => {
  it('blocks the capital hint only where it is the answer', () => {
    const blocked = COUNTRIES.filter(capitalGivesItAway).map((c) => c.code)
    expect(blocked.sort()).toEqual(['ad', 'lu', 'mc', 'sm', 'va'])
    const game = play('classic', ['sm'], [{ type: 'hint', kind: 'capital' }])
    expect(game.hints).toEqual([])
  })

  it('shows first letters and lengths', () => {
    expect(letterPattern(countryByCode('sm').name.en)).toEqual(['S__', 'M_____'])
  })

  it('shuffles without losing items', () => {
    expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4])
  })
})
