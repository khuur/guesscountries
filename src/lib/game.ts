import { COUNTRIES, countryByCode, type Country } from '../data/countries'
import { looksLike } from '../data/flags'
import { identify, normalize } from './match'
import { hasRounds, type Setup } from './setup'

export type HintKind = 'fact' | 'city' | 'neighbours' | 'capital' | 'flag' | 'letters' | 'options' | 'name'

export const BASE_POINTS = 100
export const MIN_POINTS = 10
export const WRONG_COST = 10
export const HINT_COST: Record<HintKind, number> = {
  fact: 30,
  city: 30,
  neighbours: 30,
  flag: 30,
  letters: 40,
  capital: 40,
  options: 60,
  name: 60,
}

export const TRIES = 3
export const LIVES = 3
export const START_MS = 60_000
export const CORRECT_MS = 4_000
/** Typing one of these does the same as the button. */
const SKIP_WORDS = ['skip', 'preskoči'].map(normalize)
export const SKIP_MS = 5_000
/** Points for each second left if every question is answered before the time is up. */
export const SECOND_BONUS = 10
/** With friends each question has its own clock, so nobody waits forever for the others. */
export const QUESTION_MS = 30_000
export const SPEED_BONUS = 60

export type Feedback =
  | { kind: 'wrong'; country: Country }
  | { kind: 'repeat'; country: Country }
  /** The flag of this country looks the same. Costs nothing. */
  | { kind: 'twin'; country: Country }
  | { kind: 'unknown' }

export interface Result {
  code: string
  correct: boolean
  points: number
  /** False when a typo was forgiven. */
  exact: boolean
  /** The answers tried, with the right one. */
  tries: number
  /** Whether a hint was used. */
  helped: boolean
}

export interface Game {
  id: string
  setup: Setup
  deck: string[]
  index: number
  phase: 'asking' | 'revealed' | 'over'
  score: number
  streak: number
  bestStreak: number
  lives: number
  timeLeft: number
  timeBonus: number
  /** Time spent on the current question. Only counted in games with friends. */
  questionMs: number
  hints: HintKind[]
  wrongGuesses: string[]
  feedback: Feedback | null
  results: Result[]
  /** Where the best score is stored. Null for practice and games with friends, which are not ranked. */
  bestKey: string | null
  bestBefore: number
}

export type Action =
  | { type: 'start'; id: string; setup: Setup; deck: string[]; bestKey: string | null; bestBefore: number }
  | { type: 'guess'; text: string }
  | { type: 'pin'; code: string }
  | { type: 'hint'; kind: HintKind }
  | { type: 'skip' }
  | { type: 'next' }
  | { type: 'tick'; ms: number }
  | { type: 'quit' }

export function hintKinds({ quiz, answer }: Setup): HintKind[] {
  if (quiz === 'flags') {
    // On the map the name is only half of the answer, so it can be bought as a hint.
    return answer === 'type'
      ? ['fact', 'neighbours', 'capital', 'letters', 'options']
      : ['fact', 'neighbours', 'capital', 'name']
  }
  return answer === 'type' ? ['city', 'letters', 'options'] : ['city', 'flag', 'neighbours', 'name']
}

export function hasClock({ rules }: Setup): boolean {
  return rules === 'time' || rules === 'versus'
}

export function currentCountry(game: Game): Country {
  return countryByCode(game.deck[game.index]!)
}

/** Points for the current question before the streak multiplier. */
export function worth(game: Pick<Game, 'hints' | 'wrongGuesses'>): number {
  const hintCost = game.hints.reduce((sum, kind) => sum + HINT_COST[kind], 0)
  return Math.max(MIN_POINTS, BASE_POINTS - hintCost - game.wrongGuesses.length * WRONG_COST)
}

/** 1.1 after one correct answer in a row, up to 2 after ten. */
export function multiplier(streak: number): number {
  return 1 + Math.min(streak, 10) / 10
}

/** With friends the bonus shrinks to nothing while the question's clock runs. A hint takes all of it. */
export function speedBonus(game: Pick<Game, 'setup' | 'questionMs' | 'hints'>): number {
  if (game.setup.rules !== 'versus' || game.hints.length) return 0
  return Math.max(0, Math.round(SPEED_BONUS * (1 - game.questionMs / QUESTION_MS)))
}

/** In places like San Marino or Luxembourg the capital is the answer, so it can't be a hint. */
export function capitalGivesItAway(country: Country): boolean {
  const names = [country.name.en, country.name.sl].map(normalize)
  const capitals = [country.capital.en, country.capital.sl].map(normalize)
  return capitals.some((capital) => names.some((name) => capital.includes(name) || name.includes(capital)))
}

/** "San Marino" becomes "S__ M_____", one string per word. */
export function letterPattern(name: string): string[] {
  return name.split(' ').map((word) => word[0]! + '_'.repeat(word.length - 1))
}

/** The right country and four others, neighbours first. Always the same five for a country. */
export function choices(country: Country): Country[] {
  const mix = (other: Country) => [...(country.code + other.code)].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 9973, 7)
  const others = COUNTRIES.filter((c) => c !== country && c.continent === country.continent).sort((a, b) => {
    const near = Number(country.neighbours.includes(b.code)) - Number(country.neighbours.includes(a.code))
    return near || mix(a) - mix(b)
  })
  return [country, ...others.slice(0, 4)]
}

function reveal(game: Game, correct: boolean, points: number, exact: boolean): Game {
  return {
    ...game,
    phase: 'revealed',
    feedback: null,
    results: [
      ...game.results,
      {
        code: game.deck[game.index]!,
        correct,
        points,
        exact,
        tries: game.wrongGuesses.length + Number(correct),
        helped: game.hints.length > 0,
      },
    ],
  }
}

function miss(game: Game): Game {
  return { ...reveal(game, false, 0, true), streak: 0 }
}

function answer(game: Game, country: Country, exact: boolean): Game {
  const { rules } = game.setup
  if (country.code === game.deck[game.index]) {
    const points = Math.round(worth(game) * multiplier(game.streak)) + speedBonus(game)
    const streak = game.streak + 1
    return {
      ...reveal(game, true, points, exact),
      score: game.score + points,
      streak,
      bestStreak: Math.max(game.bestStreak, streak),
      timeLeft: rules === 'time' && !game.hints.length ? game.timeLeft + CORRECT_MS : game.timeLeft,
    }
  }

  if (game.setup.quiz === 'flags' && looksLike(country.code, game.deck[game.index]!)) {
    return { ...game, feedback: { kind: 'twin', country } }
  }
  if (game.wrongGuesses.includes(country.code)) return { ...game, feedback: { kind: 'repeat', country } }

  const next: Game = {
    ...game,
    wrongGuesses: [...game.wrongGuesses, country.code],
    feedback: { kind: 'wrong', country },
    lives: rules === 'survival' ? game.lives - 1 : game.lives,
  }
  // With the options on the screen, trying them one by one would be too easy.
  const outOfTries = game.hints.includes('options') || (hasRounds(rules) && next.wrongGuesses.length >= TRIES)
  const outOfLives = rules === 'survival' && next.lives <= 0
  return outOfTries || outOfLives ? miss(next) : next
}

/** True when moving on from the current question ends the game. */
export function isLastQuestion(game: Game): boolean {
  const { rules } = game.setup
  return (
    game.index >= game.deck.length - 1 ||
    (rules === 'survival' && game.lives <= 0) ||
    (rules === 'time' && game.timeLeft <= 0)
  )
}

function tick(game: Game, ms: number): Game {
  if (game.setup.rules === 'versus') {
    const next = { ...game, questionMs: game.questionMs + ms }
    return next.questionMs < QUESTION_MS ? next : miss(next)
  }
  if (game.setup.rules !== 'time') return game
  const timeLeft = game.timeLeft - ms
  if (timeLeft > 0) return { ...game, timeLeft }
  // The open question is listed with the missed ones, so the player sees the answer.
  return { ...miss({ ...game, timeLeft: 0 }), phase: 'over' }
}

export function reducer(game: Game | null, action: Action): Game | null {
  if (action.type === 'quit') return null
  if (action.type === 'start') {
    const { id, setup, deck, bestKey, bestBefore } = action
    return {
      id,
      setup,
      deck,
      index: 0,
      phase: 'asking',
      score: 0,
      streak: 0,
      bestStreak: 0,
      lives: LIVES,
      timeLeft: START_MS,
      timeBonus: 0,
      questionMs: 0,
      hints: [],
      wrongGuesses: [],
      feedback: null,
      results: [],
      bestKey,
      bestBefore,
    }
  }
  if (!game) return game
  const { rules } = game.setup

  if (action.type === 'next') {
    if (game.phase !== 'revealed') return game
    if (isLastQuestion(game)) {
      const timeBonus = rules === 'time' ? Math.floor(game.timeLeft / 1000) * SECOND_BONUS : 0
      return { ...game, phase: 'over', timeBonus, score: game.score + timeBonus }
    }
    return {
      ...game,
      index: game.index + 1,
      phase: 'asking',
      questionMs: 0,
      hints: [],
      wrongGuesses: [],
      feedback: null,
    }
  }

  if (game.phase !== 'asking') return game
  switch (action.type) {
    case 'guess': {
      if (SKIP_WORDS.includes(normalize(action.text))) return reducer(game, { type: 'skip' })
      const match = identify(action.text, game.setup.quiz)
      // Unrecognised text is most likely a spelling problem, so it costs nothing.
      return match ? answer(game, match.country, match.exact) : { ...game, feedback: { kind: 'unknown' } }
    }
    case 'pin':
      return answer(game, countryByCode(action.code), true)
    case 'hint':
      if (game.hints.includes(action.kind) || !hintKinds(game.setup).includes(action.kind)) return game
      if (action.kind === 'capital' && capitalGivesItAway(currentCountry(game))) return game
      return { ...game, hints: [...game.hints, action.kind] }
    case 'skip':
      return miss({
        ...game,
        lives: rules === 'survival' ? game.lives - 1 : game.lives,
        timeLeft: rules === 'time' ? Math.max(0, game.timeLeft - SKIP_MS) : game.timeLeft,
      })
    case 'tick':
      return tick(game, action.ms)
  }
}
