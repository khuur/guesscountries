import { COUNTRIES, countryByCode, type Country } from '../data/countries'
import { looksLike } from '../data/similar'
import { identify, normalize } from './match'
import { neighboursOf } from './deck'
import { halfOf, inRightOrder, questionOf, type Question } from './question'
import { areNeighbours, wayBetween } from './route'
import { hasRounds, isTogether, limitsOf, type Setup } from './setup'
import { PIECES } from './veil'

export type HintKind =
  | 'fact'
  | 'city'
  | 'neighbours'
  | 'capital'
  | 'flag'
  | 'letters'
  | 'options'
  | 'name'
  /** Takes away half of the flags. */
  | 'half'
  /** Names one of the neighbours, or the next country on the way. */
  | 'one'
  /** The region of a Slovenian town. */

/** What the leader of a room gives a weaker player: the first hint for free, or more time. */
export type Boost = 'hint' | 'time'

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
  half: 40,
  one: 30,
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
export const SPEED_BONUS = 60
export const BOOST_MS = 10_000
/** Points a player can bet on a question. */
export const BETS = [0, 50, 100] as const
export type Bet = (typeof BETS)[number]
/** Time to decide. Nothing is bet after it. */
export const BET_MS = 8_000

/** A veiled flag is all there after this long, or after this part of the time for a question with friends. */
const REVEAL_MS = 24_000
const REVEAL_PART = 0.7
/** More than 1: the first squares come slowly, when each of them counts, and the last ones quickly. */
const REVEAL_CURVE = 1.3
/** What seeing the whole of it costs. */
const REVEAL_COST = 55
/** Looking for a hidden country takes many guesses, whatever the rules. */
export const DISTANCE_TRIES = 8
/** Each country more than necessary on a trip. */
const DETOUR_COST = 10
/** More time for questions with several answers. */
const LONG_MS = { distance: 30_000, route: 20_000, order: 10_000 }

/** For the instructions: what the player gets for most questions. */
export const usualSeconds = (setup: Setup): number =>
  limitsOf(setup).seconds + (LONG_MS[setup.quiz as keyof typeof LONG_MS] ?? 0) / 1000

/** Naming all neighbours takes longer when there are many. */
const NEIGHBOUR_MS = 5_000
const QUICK_NEIGHBOURS = 2
/** A learning round brings back what was missed, but not for ever. */
const MAX_LEARNING = 40
const COMES_BACK_AFTER = 3

export type Feedback =
  | { kind: 'wrong'; country: Country }
  | { kind: 'repeat'; country: Country }
  /** The flag of this country looks the same. Costs nothing. */
  | { kind: 'twin'; country: Country }
  | { kind: 'unknown' }
  /** One of the neighbours, with this many still missing. */
  | { kind: 'found'; country: Country; left: number }
  /** The next country on a trip, or one to go back to. */
  | { kind: 'step' | 'back'; country: Country }

export interface Result {
  code: string
  correct: boolean
  points: number
  /** False when a typo was forgiven. */
  exact: boolean
  /** The answers tried, with the right one. */
  tries: number
  hints: HintKind[]
  /** Somebody else was first, or the question was over before there was an answer. Says nothing about what the player knows. */
  beaten?: boolean
}

/** Somebody who has already played the same questions, and how it went. */
export interface Rival {
  name: string
  score: number
  right: number
  total: number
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
  /** The neighbours named so far, the countries of a trip, or the order the player chose. */
  found: string[]
  /** What is bet on this question. Null until the player decides. */
  bet: Bet | null
  betMs: number
  feedback: Feedback | null
  results: Result[]
  /** Where the best score is stored. Null for practice and games with friends, which are not ranked. */
  bestKey: string | null
  bestBefore: number
  /** Missed countries come back until they are known. */
  learning: boolean
  /** The day of a daily challenge, for example "2027-01-31". */
  daily: string | null
  boost: Boost | null
  /** What the questions were made from. Missing when they were chosen one by one. */
  seed: string | null
  rival: Rival | null
  /** How many results it already had when it was taken from storage. */
  resumed: number
}

type Start = Pick<Game, 'id' | 'setup' | 'deck' | 'bestKey' | 'bestBefore'> &
  Partial<Pick<Game, 'learning' | 'daily' | 'boost' | 'seed' | 'rival'>>

export type Action =
  | ({ type: 'start' } & Start)
  /** Goes on with a game from storage. */
  | { type: 'resume'; game: Game }
  | { type: 'guess'; text: string }
  | { type: 'pin'; code: string }
  | { type: 'hint'; kind: HintKind }
  /** All options, the biggest first. */
  | { type: 'order'; codes: string[] }
  | { type: 'bet'; bet: Bet }
  | { type: 'skip' }
  /** The server has ended this question. Another player was first, or there was no time left. */
  | { type: 'beaten'; index: number }
  /** Goes to the question everybody is at. */
  | { type: 'goto'; index: number }
  /** Ends the game early, for example for somebody who has dropped out. */
  | { type: 'finish' }
  | { type: 'next' }
  | { type: 'tick'; ms: number }
  | { type: 'quit' }

export function hintKinds({ topic, answer }: Question, setup: Setup): HintKind[] {
  if (setup.rules === 'versus' && !limitsOf(setup).hints) return []
  switch (topic) {
    case 'flags':
      // On the map the name is only half of the answer, so it can be bought as a hint.
      return answer === 'type'
        ? ['fact', 'neighbours', 'capital', 'letters', 'options']
        : ['fact', 'neighbours', 'capital', 'name']
    case 'capitals':
      return answer === 'type' ? ['city', 'letters', 'options'] : ['city', 'flag', 'neighbours', 'name']
    case 'shapes':
      return ['flag', 'neighbours', 'capital', 'letters', 'options']
    case 'pick':
      return ['fact', 'half']
    case 'neighbours':
      return ['one', 'letters']
    case 'route':
      return ['one', 'letters']
    case 'distance':
      return ['fact', 'flag', 'neighbours', 'letters']
    case 'bigger':
    case 'order':
      return []
  }
}

export function hasClock({ rules, quiz }: Setup): boolean {
  // The pieces of a flag appear one after another.
  return rules === 'time' || rules === 'versus' || quiz === 'reveal'
}

export const currentQuestion = ({ setup, deck, index }: Pick<Game, 'setup' | 'deck' | 'index'>): Question =>
  questionOf(setup, deck, index)

/** The neighbours still to be named. */
export const toFind = (game: Game, { country }: Question): string[] =>
  neighboursOf(country).filter((code) => !game.found.includes(code))

/** Before the question: what do you risk? Together with the others the time has to run out first. */
export const isBetting = ({ setup, phase, bet, betMs }: Game): boolean =>
  setup.rules === 'versus' &&
  limitsOf(setup).style === 'bet' &&
  phase === 'asking' &&
  betMs < BET_MS &&
  (bet === null || isTogether(setup))

/** Where a trip has come to. */
export const placeOnWay = (game: Pick<Game, 'found'>, { country }: Question): string => game.found.at(-1) ?? country.code

/** How many squares of a veiled flag are open. The whole flag is there well before the time is up. */
export function piecesShown(game: Pick<Game, 'setup' | 'questionMs' | 'boost'>, question: Question): number {
  if (!question.veiled) return PIECES
  const total = game.setup.rules === 'versus' ? questionLimit(game, question) * REVEAL_PART : REVEAL_MS
  const part = Math.min(1, game.questionMs / total)
  return 1 + Math.floor((PIECES - 1) * part ** REVEAL_CURVE)
}

/** How many wrong answers end a question, or null when only lives or time count. */
export function triesFor({ setup, hints }: Pick<Game, 'setup' | 'hints'>, { answer, topic }: Question): number | null {
  // With the options on the screen, trying them one by one would be too easy.
  if (answer === 'pick' || answer === 'order' || hints.includes('options')) return 1
  if (topic === 'distance') return DISTANCE_TRIES
  if (setup.rules === 'versus') return limitsOf(setup).tries
  return hasRounds(setup.rules) ? TRIES : null
}

/** With friends each question has its own clock, so nobody waits forever for the others. */
export function questionLimit(game: Pick<Game, 'setup' | 'boost'>, { topic, country }: Question): number {
  const many = topic === 'neighbours' ? Math.max(0, neighboursOf(country).length - QUICK_NEIGHBOURS) : 0
  const long = topic in LONG_MS ? LONG_MS[topic as keyof typeof LONG_MS] : 0
  return limitsOf(game.setup).seconds * 1000 + long + many * NEIGHBOUR_MS + (game.boost === 'time' ? BOOST_MS : 0)
}

/** The hints that cost something. */
const paidHints = ({ hints, boost }: Pick<Game, 'hints' | 'boost'>): HintKind[] =>
  boost === 'hint' ? hints.slice(1) : hints

/** Points for the current question before the streak multiplier. */
export function worth(game: Game, question: Question): number {
  const hintCost = paidHints(game).reduce((sum, kind) => sum + HINT_COST[kind], 0)
  const seen = question.veiled ? Math.round(((piecesShown(game, question) - 1) / (PIECES - 1)) * REVEAL_COST) : 0
  const detour = question.target
    ? Math.max(0, game.found.length - wayBetween(question.country.code, question.target).length) * DETOUR_COST
    : 0
  return Math.max(MIN_POINTS, BASE_POINTS - hintCost - seen - detour - game.wrongGuesses.length * WRONG_COST)
}

/** 1.1 after one correct answer in a row, up to 2 after ten. */
export function multiplier(streak: number): number {
  return 1 + Math.min(streak, 10) / 10
}

/** With friends the bonus shrinks to nothing while the question's clock runs. A hint takes all of it. */
export function speedBonus(
  game: Pick<Game, 'setup' | 'questionMs' | 'hints' | 'boost'>,
  question: Question,
): number {
  if (game.setup.rules !== 'versus' || paidHints(game).length) return 0
  // The extra seconds of a weaker player go by before the bonus starts to shrink.
  const extra = game.boost === 'time' ? BOOST_MS : 0
  const used = Math.max(0, game.questionMs - extra) / (questionLimit(game, question) - extra)
  return Math.max(0, Math.round(SPEED_BONUS * (1 - used)))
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

/** The right country and four others, similar flags or neighbours first. Always the same five for a country. */
export function choices(country: Country, close: readonly string[] = country.neighbours): Country[] {
  const mix = (other: Country) => [...(country.code + other.code)].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 9973, 7)
  const similar = close !== country.neighbours
  const others = COUNTRIES.filter(
    (c) => c !== country && (c.continent === country.continent || (similar && close.includes(c.code))),
  ).sort((a, b) => {
    const near = Number(close.includes(b.code)) - Number(close.includes(a.code))
    return near || mix(a) - mix(b)
  })
  return [country, ...others.slice(0, 4)]
}

/** In a learning round a country comes back, unless the answer was right at once and without help. */
function deckAfter({ deck, index, learning, hints, wrongGuesses }: Game, correct: boolean): string[] {
  const code = deck[index]!
  const known = correct && !hints.length && !wrongGuesses.length
  if (!learning || known || deck.length >= MAX_LEARNING || deck.includes(code, index + 1)) return deck
  return deck.toSpliced(Math.min(deck.length, index + 1 + COMES_BACK_AFTER), 0, code)
}

function reveal(game: Game, correct: boolean, points: number, exact: boolean): Game {
  return {
    ...game,
    phase: 'revealed',
    feedback: null,
    deck: deckAfter(game, correct),
    score: Math.max(0, game.score + points),
    results: [
      ...game.results,
      {
        code: game.deck[game.index]!,
        correct,
        points,
        exact,
        tries: game.wrongGuesses.length + Number(correct),
        hints: game.hints,
      },
    ],
  }
}

function miss(game: Game): Game {
  const question = currentQuestion(game)
  const points = Math.round(worth(game, question) * shareOf(game, question))
  // Nobody can lose more than they have.
  const lost = Math.min(game.score + points, game.bet ?? 0)
  return { ...reveal(game, false, points - lost, true), streak: 0 }
}

/** What an answer that is only partly right still counts for: the neighbours that were named, or the places that are right. */
function shareOf({ found }: Game, question: Question): number {
  if (question.topic === 'neighbours') return found.length / neighboursOf(question.country).length
  if (question.topic !== 'order') return 0
  const right = inRightOrder(question)
  return found.filter((code, i) => code === right[i]).length / right.length
}

function hit(game: Game, question: Question, exact: boolean): Game {
  const points = Math.round(worth(game, question) * multiplier(game.streak)) + speedBonus(game, question) + (game.bet ?? 0)
  const streak = game.streak + 1
  const quick = game.setup.rules === 'time' && !game.hints.length && question.topic !== 'neighbours'
  return {
    ...reveal(game, true, points, exact),
    streak,
    bestStreak: Math.max(game.bestStreak, streak),
    timeLeft: quick ? game.timeLeft + CORRECT_MS : game.timeLeft,
  }
}

function find(game: Game, question: Question, country: Country, exact: boolean): Game {
  const next: Game = {
    ...game,
    found: [...game.found, country.code],
    timeLeft: game.setup.rules === 'time' && !game.hints.length ? game.timeLeft + CORRECT_MS : game.timeLeft,
  }
  const left = toFind(next, question).length
  return left ? { ...next, feedback: { kind: 'found', country, left } } : hit(next, question, exact)
}

/** One country further on a trip. It ends in a neighbour of the destination. */
function travel(game: Game, question: Question, country: Country, exact: boolean): Game {
  const next: Game = { ...game, found: [...game.found, country.code] }
  if (areNeighbours(country.code, question.target!)) return hit(next, question, exact)
  return { ...next, feedback: { kind: 'step', country } }
}

function answer(game: Game, country: Country, exact: boolean): Game {
  const { rules } = game.setup
  const question = currentQuestion(game)
  const { topic } = question
  if (topic === 'neighbours') {
    if (toFind(game, question).includes(country.code)) return find(game, question, country, exact)
    if (game.found.includes(country.code)) return { ...game, feedback: { kind: 'repeat', country } }
  } else if (topic === 'route') {
    const way = [question.country.code, ...game.found]
    // Back to an earlier country, out of a dead end.
    const before = way.indexOf(country.code)
    if (before >= 0) return { ...game, found: game.found.slice(0, before), feedback: { kind: 'back', country } }
    if (areNeighbours(way.at(-1)!, country.code)) return travel(game, question, country, exact)
  } else if (country.code === question.right) {
    return hit(game, question, exact)
  }

  if (topic === 'flags' && looksLike(country.code, question.right)) {
    return { ...game, feedback: { kind: 'twin', country } }
  }
  if (game.wrongGuesses.includes(country.code)) return { ...game, feedback: { kind: 'repeat', country } }

  const next: Game = {
    ...game,
    wrongGuesses: [...game.wrongGuesses, country.code],
    feedback: { kind: 'wrong', country },
    // Every guess at a hidden country helps to find it.
    lives: rules === 'survival' && topic !== 'distance' ? game.lives - 1 : game.lives,
    // Tapping at random would be a way to win time.
    timeLeft: rules === 'time' && question.answer === 'pick' ? Math.max(0, game.timeLeft - SKIP_MS) : game.timeLeft,
  }
  const tries = triesFor(game, question)
  const outOfTries = tries !== null && next.wrongGuesses.length >= tries
  const outOfLives = rules === 'survival' && next.lives <= 0
  if (outOfTries && topic === 'distance' && rules === 'survival') return miss({ ...next, lives: next.lives - 1 })
  return outOfTries || outOfLives ? miss(next) : next
}

/** One try for all five countries at once. */
function order(game: Game, question: Question, codes: string[]): Game {
  const { rules } = game.setup
  const right = inRightOrder(question)
  if (codes.toSorted().join() !== right.toSorted().join()) return game
  const next: Game = { ...game, found: codes }
  if (codes.join() === right.join()) return hit(next, question, true)
  return miss({
    ...next,
    lives: rules === 'survival' ? game.lives - 1 : game.lives,
    timeLeft: rules === 'time' ? Math.max(0, game.timeLeft - SKIP_MS) : game.timeLeft,
  })
}

/** The question is over without an answer that counts. A right one that came too late is taken back. */
function beaten(game: Game): Game {
  if (game.phase === 'asking') {
    const { results, ...rest } = reveal(game, false, 0, true)
    return { ...rest, streak: 0, results: results.with(-1, { ...results.at(-1)!, beaten: true }) }
  }
  const last = game.results.at(-1)
  if (game.phase !== 'revealed' || !last?.correct) return game
  return {
    ...game,
    score: game.score - last.points,
    streak: 0,
    results: game.results.with(-1, { ...last, correct: false, points: 0, beaten: true }),
  }
}

/** The next question, with nothing left of the one before. */
const ask = (game: Game, index: number): Game => ({
  ...game,
  index,
  phase: 'asking',
  questionMs: 0,
  hints: [],
  wrongGuesses: [],
  found: [],
  bet: null,
  betMs: 0,
  feedback: null,
})

/** What can still be tapped. */
export const optionsLeft = (game: Pick<Game, 'hints'>, question: Question): string[] =>
  game.hints.includes('half') ? halfOf(question) : question.options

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
  if (isBetting(game)) return { ...game, betMs: game.betMs + ms }
  if (game.setup.rules === 'versus') {
    const next = { ...game, questionMs: game.questionMs + ms }
    return next.questionMs < questionLimit(game, currentQuestion(game)) ? next : miss(next)
  }
  const questionMs = game.questionMs + ms
  if (game.setup.rules !== 'time') return { ...game, questionMs }
  const timeLeft = game.timeLeft - ms
  if (timeLeft > 0) return { ...game, timeLeft, questionMs }
  // The open question is listed with the missed ones, so the player sees the answer.
  return { ...miss({ ...game, timeLeft: 0 }), phase: 'over' }
}

/** A game from storage, perhaps from an older version of the page. */
export const restored = (game: Game): Game => ({
  ...{ found: [], learning: false, daily: null, boost: null, bet: null, betMs: 0, seed: null, rival: null },
  ...game,
  resumed: game.results.length,
})

export function reducer(game: Game | null, action: Action): Game | null {
  if (action.type === 'quit') return null
  if (action.type === 'resume') return restored(action.game)
  if (action.type === 'start') {
    const { id, setup, deck, bestKey, bestBefore, learning = false, daily = null, boost = null } = action
    const { seed = null, rival = null } = action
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
      found: [],
      bet: null,
      betMs: 0,
      feedback: null,
      results: [],
      bestKey,
      bestBefore,
      learning,
      daily,
      boost,
      seed,
      rival,
      resumed: 0,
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
    return ask(game, game.index + 1)
  }
  if (action.type === 'finish') return { ...game, phase: 'over' }
  if (action.type === 'beaten') return action.index === game.index ? beaten(game) : game
  if (action.type === 'goto') {
    let next = game
    // After a break, for example in another app, several questions can be over.
    while (next.phase !== 'over' && next.index < action.index) {
      const done = next.phase === 'asking' ? beaten(next) : next
      next = done.index >= done.deck.length - 1 ? { ...done, phase: 'over' } : ask(done, done.index + 1)
    }
    return next
  }

  if (game.phase !== 'asking') return game
  if (action.type === 'bet') return isBetting(game) ? { ...game, bet: action.bet } : game
  if (isBetting(game) && action.type !== 'tick') return game
  const question = currentQuestion(game)
  switch (action.type) {
    case 'guess': {
      if (SKIP_WORDS.includes(normalize(action.text))) return reducer(game, { type: 'skip' })
      const { topic, country, target } = question
      const expected =
        topic === 'neighbours'
          ? toFind(game, question)
          : topic === 'route'
            ? wayBetween(placeOnWay(game, question), target!)
            : [country.code]
      const named = topic === 'capitals' ? topic : 'flags'
      const match = identify(action.text, named, expected.map(countryByCode))
      // Unrecognised text is most likely a spelling problem, so it costs nothing.
      return match ? answer(game, match.country, match.exact) : { ...game, feedback: { kind: 'unknown' } }
    }
    case 'pin':
      if (question.answer === 'pick' && !optionsLeft(game, question).includes(action.code)) return game
      return answer(game, countryByCode(action.code), true)
    case 'order':
      return question.answer === 'order' ? order(game, question, action.codes) : game
    case 'hint': {
      if (game.hints.includes(action.kind) || !hintKinds(question, game.setup).includes(action.kind)) return game
      if (action.kind === 'capital' && capitalGivesItAway(question.country)) return game
      const next: Game = { ...game, hints: [...game.hints, action.kind] }
      if (action.kind !== 'one') return next
      if (question.target) {
        const [step] = wayBetween(placeOnWay(game, question), question.target)
        return travel(next, question, countryByCode(step!), true)
      }
      return find(next, question, countryByCode(toFind(game, question)[0]!), true)
    }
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
