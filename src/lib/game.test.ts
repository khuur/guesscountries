import { describe, expect, it } from 'vitest'
import { COUNTRIES, countryByCode } from '../data/countries'
import { neighboursOf, newDeck, shuffle } from './deck'
import {
  capitalGivesItAway,
  choices,
  hintKinds,
  letterPattern,
  reducer,
  START_MS,
  type Action,
  type Game,
} from './game'
import { numberOf, questionOf } from './question'
import {
  ANSWERS,
  bestKey,
  canPin,
  CONTINENTS,
  DEFAULT_SETUP,
  isSetup,
  LENGTHS,
  QUIZZES,
  RULES,
  regionsFor,
  setupOf,
  tidy,
  toggleRegion,
  type Region,
  type Setup,
} from './setup'

const QUESTION_MS = 30_000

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
    expect(play({}, ['si'], [fact, fact, guess('Slovakia'), guess('Slovenia')]).score).toBe(60)
  })

  it('leaves one try after the options', () => {
    const options: Action = { type: 'hint', kind: 'options' }
    for (const rules of ['classic', 'time', 'survival', 'versus'] as const) {
      const game = play({ rules }, ['si', 'hr'], [options, guess('Slovakia')])
      expect(game).toMatchObject({ phase: 'revealed', results: [{ code: 'si', correct: false }] })
      expect(game.lives).toBe(rules === 'survival' ? 2 : 3)
    }
    expect(play({}, ['si'], [options, guess('Slovenia')]).results).toMatchObject([{ correct: true }])
  })

  it('remembers the tries and the hints', () => {
    const fact: Action = { type: 'hint', kind: 'fact' }
    const game = play({}, ['si', 'hr', 'it'], [guess('Slovakia'), guess('Slovenia'), next, fact, skip, next, guess('Italy')])
    expect(game.results.map(({ tries, hints }) => [tries, hints])).toEqual([[2, []], [0, ['fact']], [1, []]])
  })

  it('never goes below the minimum', () => {
    const hints = hintKinds(questionOf(DEFAULT_SETUP, ['si'], 0), DEFAULT_SETUP).map((kind): Action => ({ type: 'hint', kind }))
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

  it('does not count a country with the same flag', () => {
    const game = play({}, ['ro'], [guess('Chad')])
    expect(game).toMatchObject({ wrongGuesses: [], phase: 'asking', feedback: { kind: 'twin', country: { code: 'td' } } })
    expect(play({ quiz: 'capitals' }, ['ro'], [guess("N'Djamena")]).wrongGuesses).toEqual(['td'])
  })

  it('skips when the player types it', () => {
    for (const text of ['skip', ' Skip ', 'preskoči', 'PRESKOCI']) {
      expect(play({}, ['si', 'hr'], [guess(text)])).toMatchObject({ phase: 'revealed', results: [{ correct: false }] })
    }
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

  it('adds no time after a hint', () => {
    expect(play(time, ['si', 'hr'], [{ type: 'hint', kind: 'fact' }, guess('Slovenia')]).timeLeft).toBe(START_MS)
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

describe('with friends', () => {
  const versus = { rules: 'versus' } as const
  it('gives more points for a faster answer', () => {
    expect(play(versus, ['si'], [guess('Slovenia')]).score).toBe(160)
    expect(play(versus, ['si'], [tick(QUESTION_MS / 2), guess('Slovenia')]).score).toBe(130)
  })

  it('gives nothing for speed after a hint', () => {
    expect(play(versus, ['si'], [{ type: 'hint', kind: 'fact' }, guess('Slovenia')]).score).toBe(70)
  })

  it('has a new clock for each question', () => {
    const game = play(versus, ['si', 'hr'], [tick(QUESTION_MS)])
    expect(game).toMatchObject({ phase: 'revealed', results: [{ code: 'si', correct: false }] })
    expect(reducer(game, next)).toMatchObject({ phase: 'asking', questionMs: 0, index: 1 })
  })
})

describe('the rules of a room', () => {
  const versus = { rules: 'versus' } as const
  const hint = (kind: 'fact' | 'options'): Action => ({ type: 'hint', kind })

  it('can change the time, the tries and the hints', () => {
    expect(play({ ...versus, seconds: 15 }, ['si'], [tick(15_000)]).phase).toBe('revealed')
    expect(play({ ...versus, seconds: 60 }, ['si'], [tick(30_000), guess('Slovenia')]).score).toBe(130)
    expect(play({ ...versus, tries: 1 }, ['si'], [guess('Italy')]).phase).toBe('revealed')
    expect(play({ ...versus, hints: false }, ['si'], [hint('fact')]).hints).toEqual([])
    // Alone they don't count.
    expect(play({ tries: 1, hints: false }, ['si'], [hint('fact'), guess('Italy')])).toMatchObject({ phase: 'asking', hints: ['fact'] })
  })

  const boosted = (boost: 'hint' | 'time', actions: Action[]) =>
    actions.reduce<Game | null>(reducer, { ...play(versus, ['si', 'hr'], []), boost })!
  it('can help weaker players', () => {
    expect(boosted('hint', [hint('fact'), guess('Slovenia')]).score).toBe(160)
    expect(boosted('hint', [hint('fact'), hint('options'), guess('Slovenia')]).score).toBe(40)
    expect(boosted('time', [tick(39_000)]).phase).toBe('asking')
    expect(boosted('time', [tick(10_000), guess('Slovenia')]).score).toBe(160)
    expect(boosted('time', [tick(40_000)]).phase).toBe('revealed')
  })
})

describe('other questions', () => {
  const picks = (quiz: 'pick' | 'bigger', code: string) => questionOf({ ...DEFAULT_SETUP, quiz, regions: CONTINENTS }, [code], 0)

  it('have six different flags to pick from', () => {
    for (const { code } of COUNTRIES) {
      const { options, right } = picks('pick', code)
      expect(new Set(options).size, code).toBe(6)
      expect(options).toContain(code)
      expect(right).toBe(code)
      // Flags that look the same would be unfair.
      expect(['id mc', 'ro td'].some((pair) => pair.includes(code) && pair.split(' ').every((c) => options.includes(c)))).toBe(false)
    }
  })

  it('compare two countries that clearly differ', () => {
    for (const { code, continent } of COUNTRIES) {
      if (continent === 'territories') continue
      const { options, right, measure } = picks('bigger', code)
      expect(options).toHaveLength(2)
      expect(options).toContain(code)
      const other = options.find((option) => option !== right)!
      expect(numberOf(right, measure!) / numberOf(other, measure!)).toBeGreaterThanOrEqual(1.2)
    }
  })

  it('allow one tap', () => {
    const { options, right } = questionOf({ ...DEFAULT_SETUP, quiz: 'pick' }, ['si'], 0)
    const wrong = options.find((code) => code !== right)!
    expect(play({ quiz: 'pick' }, ['si'], [pin(wrong)]).results).toMatchObject([{ correct: false, tries: 1 }])
    expect(play({ quiz: 'pick' }, ['si'], [pin(right)]).score).toBe(100)
    expect(play({ quiz: 'pick' }, ['si'], [pin('xx')]).phase).toBe('asking')
    expect(play({ quiz: 'pick', rules: 'time' }, ['si', 'hr'], [pin(wrong)]).timeLeft).toBe(START_MS - 5000)
    const half = play({ quiz: 'pick' }, ['si'], [{ type: 'hint', kind: 'half' }])
    expect(options.filter((code) => reducer(half, pin(code)) !== half)).toHaveLength(3)
  })

  it('ask for every neighbour', () => {
    const game = play({ quiz: 'neighbours' }, ['si'], [guess('Italy'), guess('Avstrija'), guess('Italy'), guess('Hungary')])
    expect(game).toMatchObject({ phase: 'asking', found: ['it', 'at', 'hu'], wrongGuesses: [], score: 0 })
    expect(reducer(game, guess('Croatia'))).toMatchObject({ phase: 'revealed', score: 100, results: [{ correct: true }] })
    // Three of four count for something.
    expect(reducer(game, skip)).toMatchObject({ score: 75, results: [{ correct: false, points: 75 }], streak: 0 })
    const helped = play({ quiz: 'neighbours' }, ['pt'], [{ type: 'hint', kind: 'one' }])
    expect(helped).toMatchObject({ phase: 'revealed', score: 70 })
    expect(neighboursOf(countryByCode('br'))).not.toContain('gf')
  })

  it('take turns in a mixed game', () => {
    const deck = ['si', 'hr', 'it', 'fr', 'de', 'es', 'mc', 'at', 'ch', 'va']
    const kinds = deck.map((_, i) => {
      const { topic, answer } = questionOf({ ...DEFAULT_SETUP, quiz: 'mixed' }, deck, i)
      return `${topic} ${answer}`
    })
    expect(kinds.slice(0, 5)).toEqual(['flags type', 'capitals type', 'pick pick', 'flags pin', 'shapes type'])
    // Vatican City has no outline to show.
    expect(kinds[9]).toBe('flags type')
  })

  it('all have enough to ask about', () => {
    for (const quiz of QUIZZES) {
      for (const region of regionsFor(quiz)) {
        expect(newDeck({ ...DEFAULT_SETUP, quiz, regions: [region] }).length, `${quiz} ${region}`).toBeGreaterThan(2)
      }
    }
  })

  it('leave out what makes no sense', () => {
    const chosen = { ...DEFAULT_SETUP, answer: 'pin', regions: ['territories'] } as const
    expect(tidy({ ...chosen, regions: ['territories'], quiz: 'bigger' })).toMatchObject({ answer: 'type', regions: ['europe'] })
    expect(tidy({ ...chosen, regions: ['territories'], quiz: 'flags' })).toMatchObject({ answer: 'pin', regions: ['territories'] })
    expect(QUIZZES.filter(canPin)).toEqual(['flags', 'capitals', 'lookalikes'])
  })

  it('know towns with the same name', () => {
    expect(play({ quiz: 'capitals' }, ['ky'], [guess('George Town')]).score).toBe(100)
    expect(play({ quiz: 'capitals' }, ['gy'], [guess('Georgetown')]).score).toBe(100)
  })
})

describe('a learning round', () => {
  const learn = (actions: Action[], deck = ['si', 'hr', 'it', 'fr', 'de', 'es']) =>
    actions.reduce<Game | null>(reducer, { ...play({}, deck, []), learning: true })!
  it('brings back what was missed or needed help', () => {
    const game = learn([skip, next, guess('Croatia'), next, { type: 'hint', kind: 'fact' }, guess('Italy')])
    expect(game.deck).toEqual(['si', 'hr', 'it', 'fr', 'si', 'de', 'it', 'es'])
  })

  it('goes on until everything is known', () => {
    const game = learn([skip, next, guess('Slovenia'), next], ['si'])
    expect(game).toMatchObject({ phase: 'over', deck: ['si', 'si'] })
  })
})

describe('helpers', () => {
  it('blocks the capital hint only where it is the answer', () => {
    const blocked = COUNTRIES.filter(capitalGivesItAway).map((c) => c.code)
    expect(blocked.sort()).toEqual([
      'ad', 'dj', 'dz', 'gi', 'gt', 'gw', 'hk', 'kw', 'lu', 'mc', 'mo', 'mx', 'pa', 'sg', 'sm', 'st', 'sv', 'tn', 'va',
    ])
    expect(play({}, ['sm'], [{ type: 'hint', kind: 'capital' }]).hints).toEqual([])
  })

  it('shows first letters and lengths', () => {
    expect(letterPattern(countryByCode('sm').name.en)).toEqual(['S__', 'M_____'])
  })

  it('offers three different countries, the right one among them', () => {
    for (const country of COUNTRIES) {
      const options = choices(country)
      expect(new Set(options).size).toBe(5)
      expect(options).toContain(country)
    }
  })

  it('makes decks of the chosen region and length', () => {
    const asia = newDeck({ ...DEFAULT_SETUP, regions: ['asia', 'oceania'], length: 20 })
    expect(asia).toHaveLength(20)
    expect(asia.every((code) => countryByCode(code).continent !== 'europe')).toBe(true)
    expect(newDeck({ ...DEFAULT_SETUP, regions: CONTINENTS, rules: 'survival' })).toHaveLength(197)
    expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4])
  })

  it('keeps best scores of different setups apart', () => {
    const places: Region[][] = [['europe'], ['asia'], ['europe', 'asia'], ['northAmerica', 'southAmerica'], CONTINENTS, [...CONTINENTS, 'territories']]
    const setups = QUIZZES.flatMap((quiz) =>
      places.flatMap((regions) =>
        ANSWERS.flatMap((answer) =>
          RULES.flatMap((rules) => LENGTHS.map((length): Setup => ({ quiz, regions, answer, rules, length }))),
        ),
      ),
    )
    const keys = setups.map(bestKey)
    // Four kinds of game: two with four lengths each, two where the length doesn't matter.
    expect(new Set(keys).size).toBe(QUIZZES.length * places.length * 2 * (4 + 4 + 1 + 1))
    for (const key of keys) expect(bestKey(setupOf(key)!)).toBe(key)
    for (const key of ['', 'flags-mars-classic-10', 'flags-europe-chess']) expect(setupOf(key)).toBeNull()
    // Scores saved by the first version still count.
    expect(bestKey(DEFAULT_SETUP)).toBe('flags-europe-classic-10')
    expect(bestKey({ ...DEFAULT_SETUP, answer: 'pin' })).toBe('flags-europe-map-10')
  })
  it('chooses continents in a fixed order and always keeps one', () => {
    expect(toggleRegion(['asia'], 'europe')).toEqual(['europe', 'asia'])
    expect(toggleRegion(['europe', 'asia'], 'europe')).toEqual(['asia'])
    expect(toggleRegion(['asia'], 'asia')).toEqual(['asia'])
    expect(toggleRegion(CONTINENTS, 'africa')).toEqual(['africa'])
    expect(toggleRegion(CONTINENTS, 'territories')).toEqual([...CONTINENTS, 'territories'])
    expect(toggleRegion([...CONTINENTS, 'territories'], 'africa')).toEqual(['africa', 'territories'])
    expect(isSetup({ ...DEFAULT_SETUP, regions: [] })).toBe(false)
    expect(isSetup({ ...DEFAULT_SETUP, regions: ['asia', 'europe'] })).toBe(false)
    expect(isSetup({ ...DEFAULT_SETUP, regions: ['europe', 'europe'] })).toBe(false)
  })
})
