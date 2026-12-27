import { countriesIn } from './deck'
import type { Game } from './game'
import { CONTINENTS, type Region } from './setup'
import { tallyOf, type Stats } from './stats'

/** Those for a perfect continent are called after it. */
export type Badge =
  | Region
  | 'streak10'
  | 'streak25'
  | 'known50'
  | 'known100'
  | 'knownAll'
  | 'survivor'
  | 'sprinter'
  | 'win'
  | 'wins10'
  | 'daily'
  | 'daily7'

/** In the order in which they are shown. */
export const BADGES: Badge[] = [
  'streak10', 'streak25', 'known50', 'known100', 'knownAll',
  ...CONTINENTS, 'territories',
  'survivor', 'sprinter', 'win', 'wins10', 'daily', 'daily7',
]

const SURVIVOR = 25
const SPRINTER = 20

interface Facts {
  stats: Stats
  /** The game on the screen, if there is one. */
  game: Game | null
  /** Days in a row with a daily challenge. */
  run: number
}

/** Every flag or capital of one continent, right at the first try. */
function perfectPlace(game: Game): Region | null {
  const { quiz, regions, length } = game.setup
  const [place, second] = regions
  if (!place || second || length !== 'all' || !['flags', 'capitals'].includes(quiz)) return null
  if (game.results.length < countriesIn(regions).length || game.learning) return null
  return game.results.every(({ correct, tries }) => correct && tries === 1) ? place : null
}

/** Everything the player has earned by now. */
export function earned({ stats, game, run }: Facts): Badge[] {
  const known = countriesIn(CONTINENTS).filter(({ code }) => tallyOf(stats, 'flags', code)?.known).length
  const over = game?.phase === 'over' ? game : null
  const right = over ? over.results.filter(({ correct }) => correct).length : 0
  const place = over && perfectPlace(over)
  const list: [Badge, boolean][] = [
    ['streak10', stats.bestStreak >= 10],
    ['streak25', stats.bestStreak >= 25],
    ['known50', known >= 50],
    ['known100', known >= 100],
    ['knownAll', known >= countriesIn(CONTINENTS).length],
    ['survivor', over?.setup.rules === 'survival' && right >= SURVIVOR],
    ['sprinter', over?.setup.rules === 'time' && right >= SPRINTER],
    ['win', stats.versus.win >= 1],
    ['wins10', stats.versus.win >= 10],
    ['daily', run >= 1],
    ['daily7', run >= 7],
  ]
  return [...list.filter(([, has]) => has).map(([badge]) => badge), ...(place ? [place] : [])]
}
