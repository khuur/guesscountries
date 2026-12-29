import { countryByCode } from '../data/countries'
import { countriesIn, neighboursOf } from './deck'
import { currentQuestion, piecesShown, type Game } from './game'
import { wayBetween } from './route'
import { CONTINENTS, QUIZZES, type Region } from './setup'
import { tallyOf, type Stats } from './stats'
import { PIECES } from './veil'

// Called achievements on the screen. In storage and in the code they are still badges.

/** Those for a perfect continent are called after it. */
export type Badge =
  | Region
  | 'known10' | 'known50' | 'known100' | 'knownAll' | 'everywhere' | 'islands10'
  | 'capitals25' | 'capitals100' | 'capitalsAll' | 'shapes25' | 'borders25'
  | 'allContinents'
  | 'streak10' | 'streak25' | 'streak50' | 'survivor' | 'survivor50' | 'sprinter' | 'sprinter30'
  | 'clean' | 'pinpoint' | 'eagle' | 'compass' | 'traveller' | 'neighbourly'
  | 'games10' | 'games50' | 'games200' | 'daily' | 'daily7' | 'daily30' | 'dailies20' | 'dailyClean' | 'late' | 'explorer'
  | 'friends' | 'win' | 'wins10' | 'wins25' | 'rival'

export type BadgeGroup = 'collection' | 'places' | 'feats' | 'habit' | 'together'

interface Facts {
  stats: Stats
  /** The game on the screen, if there is one. */
  game: Game | null
  /** Days in a row with a daily challenge. */
  run: number
  /** What was earned before. */
  had?: readonly Badge[]
}

interface Goal {
  badge: Badge
  goal: number
  /** How far the player is. */
  value: (facts: Facts) => number
  /** The value stays between games, so there is something to show while it grows. */
  lasting?: boolean
}

const known = (topic: 'flags' | 'capitals' | 'shapes' | 'neighbours', of = countriesIn(CONTINENTS)) => ({ stats }: Facts) =>
  of.filter(({ code }) => tallyOf(stats, topic, code)?.known).length
const all = countriesIn(CONTINENTS)

const finished = ({ game }: Facts): Game | null => (game?.phase === 'over' ? game : null)
const rightIn = (rules: 'survival' | 'time') => (facts: Facts) => {
  const game = finished(facts)
  return game?.setup.rules === rules ? game.results.filter(({ correct }) => correct).length : 0
}
const yes = (test: (facts: Facts) => boolean | undefined | null) => (facts: Facts) => (test(facts) ? 1 : 0)

/** Every question right at once and without help. */
const spotless = (game: Game, atLeast: number) =>
  !game.learning &&
  game.results.length >= atLeast &&
  game.results.every(({ correct, tries, hints }) => correct && tries === 1 && !hints.length)

/** Every flag or capital of one group, right at the first try. */
const perfect = (place: Region) =>
  yes((facts) => {
    const game = finished(facts)
    if (!game || game.learning) return false
    const { quiz, regions, length } = game.setup
    if (regions.length !== 1 || regions[0] !== place || length !== 'all' || !['flags', 'capitals'].includes(quiz)) return false
    return (
      game.results.length >= countriesIn(regions).length &&
      game.results.every(({ correct, tries }) => correct && tries === 1)
    )
  })

/** The question that was just answered, right and without help. */
function justSolved({ game }: Facts) {
  const last = game?.results.at(-1)
  if (game?.phase !== 'revealed' || !last?.correct || last.hints.length) return null
  return { game, last, question: currentQuestion(game) }
}

const EAGLE_PART = 0.2
const COMPASS_TRIES = 4
const TRIP = 4
const MANY_NEIGHBOURS = 7

export const BADGE_GROUPS: [BadgeGroup, Goal[]][] = [
  ['collection', [
    { badge: 'known10', goal: 10, lasting: true, value: known('flags') },
    { badge: 'known50', goal: 50, lasting: true, value: known('flags') },
    { badge: 'known100', goal: 100, lasting: true, value: known('flags') },
    { badge: 'knownAll', goal: all.length, lasting: true, value: known('flags') },
    {
      badge: 'everywhere', goal: CONTINENTS.length, lasting: true,
      value: (facts) => CONTINENTS.filter((place) => known('flags', countriesIn([place]))(facts) > 0).length,
    },
    { badge: 'islands10', goal: 10, lasting: true, value: known('flags', all.filter(({ neighbours }) => !neighbours.length)) },
    { badge: 'capitals25', goal: 25, lasting: true, value: known('capitals') },
    { badge: 'capitals100', goal: 100, lasting: true, value: known('capitals') },
    { badge: 'capitalsAll', goal: all.length, lasting: true, value: known('capitals') },
    { badge: 'shapes25', goal: 25, lasting: true, value: known('shapes') },
    { badge: 'borders25', goal: 25, lasting: true, value: known('neighbours') },
  ]],
  ['places', [
    ...[...CONTINENTS, 'territories' as const].map((place) => ({ badge: place, goal: 1, value: perfect(place) })),
    {
      badge: 'allContinents', goal: CONTINENTS.length, lasting: true,
      value: ({ had = [] }) => CONTINENTS.filter((place) => had.includes(place)).length,
    },
  ]],
  ['feats', [
    { badge: 'streak10', goal: 10, lasting: true, value: ({ stats }) => stats.bestStreak },
    { badge: 'streak25', goal: 25, lasting: true, value: ({ stats }) => stats.bestStreak },
    { badge: 'streak50', goal: 50, lasting: true, value: ({ stats }) => stats.bestStreak },
    { badge: 'survivor', goal: 25, value: rightIn('survival') },
    { badge: 'survivor50', goal: 50, value: rightIn('survival') },
    { badge: 'sprinter', goal: 20, value: rightIn('time') },
    { badge: 'sprinter30', goal: 30, value: rightIn('time') },
    { badge: 'clean', goal: 1, value: yes((facts) => finished(facts) && spotless(finished(facts)!, 20)) },
    {
      badge: 'pinpoint', goal: 1,
      value: yes((facts) => {
        const game = finished(facts)
        return game?.setup.answer === 'pin' && ['flags', 'capitals'].includes(game.setup.quiz) && spotless(game, 10)
      }),
    },
    {
      badge: 'eagle', goal: 1,
      value: yes((facts) => {
        const solved = justSolved(facts)
        return solved?.question.veiled && piecesShown(solved.game, solved.question) <= PIECES * EAGLE_PART
      }),
    },
    {
      badge: 'compass', goal: 1,
      value: yes((facts) => {
        const solved = justSolved(facts)
        return solved?.question.topic === 'distance' && solved.last.tries <= COMPASS_TRIES
      }),
    },
    {
      badge: 'traveller', goal: 1,
      value: yes((facts) => {
        const solved = justSolved(facts)
        if (!solved?.question.target) return false
        const { game, question } = solved
        const shortest = wayBetween(question.country.code, question.target!).length
        return shortest >= TRIP && game.found.length === shortest
      }),
    },
    {
      badge: 'neighbourly', goal: 1,
      value: yes((facts) => {
        const solved = justSolved(facts)
        return solved?.question.topic === 'neighbours' && neighboursOf(countryByCode(solved.last.code)).length >= MANY_NEIGHBOURS
      }),
    },
  ]],
  ['habit', [
    { badge: 'games10', goal: 10, lasting: true, value: ({ stats }) => stats.games },
    { badge: 'games50', goal: 50, lasting: true, value: ({ stats }) => stats.games },
    { badge: 'games200', goal: 200, lasting: true, value: ({ stats }) => stats.games },
    { badge: 'daily', goal: 1, value: ({ run, stats }) => Math.max(run, stats.dailies) },
    { badge: 'daily7', goal: 7, lasting: true, value: ({ run }) => run },
    { badge: 'daily30', goal: 30, lasting: true, value: ({ run }) => run },
    { badge: 'dailies20', goal: 20, lasting: true, value: ({ stats }) => stats.dailies },
    { badge: 'dailyClean', goal: 1, value: yes((facts) => !!finished(facts)?.daily && spotless(finished(facts)!, 10)) },
    { badge: 'late', goal: 1, value: ({ stats }) => stats.late },
    { badge: 'explorer', goal: QUIZZES.length, lasting: true, value: ({ stats }) => stats.quizzes.length },
  ]],
  ['together', [
    { badge: 'friends', goal: 1, value: ({ stats: { versus } }) => versus.win + versus.loss + versus.draw },
    { badge: 'win', goal: 1, value: ({ stats }) => stats.versus.win },
    { badge: 'wins10', goal: 10, lasting: true, value: ({ stats }) => stats.versus.win },
    { badge: 'wins25', goal: 25, lasting: true, value: ({ stats }) => stats.versus.win },
    {
      badge: 'rival', goal: 1,
      value: yes((facts) => {
        const game = finished(facts)
        return game?.rival && game.score > game.rival.score
      }),
    },
  ]],
]

const GOALS = BADGE_GROUPS.flatMap(([, goals]) => goals)
/** In the order in which they are shown. */
export const BADGES: Badge[] = GOALS.map(({ badge }) => badge)

/** Everything the player has earned by now. */
export const earned = (facts: Facts): Badge[] =>
  GOALS.filter(({ goal, value }) => value(facts) >= goal).map(({ badge }) => badge)

export interface Progress {
  badge: Badge
  value: number
  goal: number
}

/** How far the player is with those that grow from game to game. */
export function progressOf(facts: Facts): Progress[] {
  return GOALS.filter(({ badge, lasting }) => lasting && !facts.had?.includes(badge)).map(({ badge, goal, value }) => ({
    badge,
    goal,
    value: Math.min(value(facts), goal),
  }))
}

/** The ones that need the smallest part more. Of several with the same count, like 50 and 100 flags, only the next. */
export function nearest(progress: Progress[], count: number): Progress[] {
  const kind = (badge: Badge) => badge.replace(/(\d+|All)$/, '')
  return progress
    .filter(({ badge, value }, i) => value > 0 && progress.findIndex((other) => kind(other.badge) === kind(badge)) === i)
    .toSorted((a, b) => b.value / b.goal - a.value / a.goal)
    .slice(0, count)
}
