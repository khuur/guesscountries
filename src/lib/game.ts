import { countryByCode, type Country } from '../data/countries'
import { identify, normalize } from './match'

export type Mode = 'classic' | 'map' | 'time' | 'survival'
export type HintKind = 'fact' | 'neighbours' | 'capital' | 'letters' | 'name'

export const BASE_POINTS = 100
export const MIN_POINTS = 10
export const WRONG_COST = 10
export const HINT_COST: Record<HintKind, number> = { fact: 20, neighbours: 20, capital: 30, letters: 25, name: 40 }

/** On the map the name is only half of the answer, so it can be bought as a hint. */
export function hintKinds(mode: Mode): HintKind[] {
  return ['fact', 'neighbours', 'capital', mode === 'map' ? 'name' : 'letters']
}

/** Modes with a chosen number of flags and a limited number of tries for each. */
export function hasRounds(mode: Mode): boolean {
  return mode === 'classic' || mode === 'map'
}

export const TRIES = 3
export const LIVES = 3
export const START_MS = 60_000
export const CORRECT_MS = 4_000
export const SKIP_MS = 5_000
/** Points for each second left if every flag is answered before the time is up. */
export const SECOND_BONUS = 10

export type Feedback =
  | { kind: 'wrong'; country: Country }
  | { kind: 'repeat'; country: Country }
  | { kind: 'unknown' }

export interface Result {
  code: string
  correct: boolean
  points: number
  /** False when a typo was forgiven. */
  exact: boolean
}

export interface Game {
  mode: Mode
  deck: string[]
  index: number
  phase: 'asking' | 'revealed' | 'over'
  score: number
  streak: number
  bestStreak: number
  lives: number
  timeLeft: number
  timeBonus: number
  hints: HintKind[]
  wrongGuesses: string[]
  feedback: Feedback | null
  results: Result[]
  /** Where the best score is stored. Null for practice rounds, which are not ranked. */
  bestKey: string | null
  bestBefore: number
}

export type Action =
  | { type: 'start'; mode: Mode; deck: string[]; bestKey: string | null; bestBefore: number }
  | { type: 'guess'; text: string }
  | { type: 'pin'; code: string }
  | { type: 'hint'; kind: HintKind }
  | { type: 'skip' }
  | { type: 'next' }
  | { type: 'tick'; ms: number }
  | { type: 'quit' }

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

export function currentCountry(game: Game): Country {
  return countryByCode(game.deck[game.index]!)
}

/** Points for the current flag before the streak multiplier. */
export function worth(game: Pick<Game, 'hints' | 'wrongGuesses'>): number {
  const hintCost = game.hints.reduce((sum, kind) => sum + HINT_COST[kind], 0)
  return Math.max(MIN_POINTS, BASE_POINTS - hintCost - game.wrongGuesses.length * WRONG_COST)
}

/** 1.1 after one correct answer in a row, up to 2 after ten. */
export function multiplier(streak: number): number {
  return 1 + Math.min(streak, 10) / 10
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

function reveal(game: Game, correct: boolean, points: number, exact: boolean): Game {
  return {
    ...game,
    phase: 'revealed',
    feedback: null,
    results: [...game.results, { code: game.deck[game.index]!, correct, points, exact }],
  }
}

function miss(game: Game): Game {
  return { ...reveal(game, false, 0, true), streak: 0 }
}

function guess(game: Game, text: string): Game {
  const match = identify(text)
  // Unrecognised text is most likely a spelling problem, so it costs nothing.
  if (!match) return { ...game, feedback: { kind: 'unknown' } }

  return answer(game, match.country, match.exact)
}

function answer(game: Game, country: Country, exact: boolean): Game {
  if (country.code === game.deck[game.index]) {
    const points = Math.round(worth(game) * multiplier(game.streak))
    const streak = game.streak + 1
    return {
      ...reveal(game, true, points, exact),
      score: game.score + points,
      streak,
      bestStreak: Math.max(game.bestStreak, streak),
      timeLeft: game.mode === 'time' ? game.timeLeft + CORRECT_MS : game.timeLeft,
    }
  }

  if (game.wrongGuesses.includes(country.code)) return { ...game, feedback: { kind: 'repeat', country } }

  const next: Game = {
    ...game,
    wrongGuesses: [...game.wrongGuesses, country.code],
    feedback: { kind: 'wrong', country },
    lives: game.mode === 'survival' ? game.lives - 1 : game.lives,
  }
  const outOfTries = hasRounds(game.mode) && next.wrongGuesses.length >= TRIES
  const outOfLives = game.mode === 'survival' && next.lives <= 0
  return outOfTries || outOfLives ? miss(next) : next
}

/** True when moving on from the current flag ends the game. */
export function isLastFlag(game: Game): boolean {
  return (
    game.index >= game.deck.length - 1 ||
    (game.mode === 'survival' && game.lives <= 0) ||
    (game.mode === 'time' && game.timeLeft <= 0)
  )
}

export function reducer(game: Game | null, action: Action): Game | null {
  if (action.type === 'quit') return null
  if (action.type === 'start') {
    return {
      mode: action.mode,
      deck: action.deck,
      index: 0,
      phase: 'asking',
      score: 0,
      streak: 0,
      bestStreak: 0,
      lives: LIVES,
      timeLeft: START_MS,
      timeBonus: 0,
      hints: [],
      wrongGuesses: [],
      feedback: null,
      results: [],
      bestKey: action.bestKey,
      bestBefore: action.bestBefore,
    }
  }
  if (!game) return game

  if (action.type === 'next') {
    if (game.phase !== 'revealed') return game
    if (isLastFlag(game)) {
      const timeBonus = game.mode === 'time' ? Math.floor(game.timeLeft / 1000) * SECOND_BONUS : 0
      return { ...game, phase: 'over', timeBonus, score: game.score + timeBonus }
    }
    return { ...game, index: game.index + 1, phase: 'asking', hints: [], wrongGuesses: [], feedback: null }
  }

  if (game.phase !== 'asking') return game
  switch (action.type) {
    case 'guess':
      return guess(game, action.text)
    case 'pin':
      return answer(game, countryByCode(action.code), true)
    case 'hint':
      if (game.hints.includes(action.kind)) return game
      if (action.kind === 'capital' && capitalGivesItAway(currentCountry(game))) return game
      return { ...game, hints: [...game.hints, action.kind] }
    case 'skip':
      return miss({
        ...game,
        lives: game.mode === 'survival' ? game.lives - 1 : game.lives,
        timeLeft: game.mode === 'time' ? Math.max(0, game.timeLeft - SKIP_MS) : game.timeLeft,
      })
    case 'tick': {
      const timeLeft = game.timeLeft - action.ms
      if (timeLeft > 0) return { ...game, timeLeft }
      // Time ran out on this flag: list it with the missed ones so the player sees the answer.
      return { ...miss({ ...game, timeLeft: 0 }), phase: 'over' }
    }
  }
}
