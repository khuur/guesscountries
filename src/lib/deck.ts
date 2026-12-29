import { COUNTRIES, type Country } from '../data/countries'
import { similarTo } from '../data/similar'
import { seeded, shuffle } from './random'
import { canTravel, neighboursOf } from './route'
import { hasRounds, isKnockout, type Quiz, type Region, type Setup } from './setup'

export { neighboursOf, shuffle }

/** Too small or too scattered to know them by their outline. The others are in src/data/outlines.json. */
export const NO_SHAPE = 'ad ag bb bh bs cv dm fm gd ki kn lc li mc mh mt mu mv nr pw sb sc sg sm st to tv va vc vu'.split(' ')

export function countriesIn(regions: readonly Region[]): Country[] {
  return COUNTRIES.filter((c) => regions.includes(c.continent))
}

function fits(country: Country, quiz: Quiz): boolean {
  switch (quiz) {
    case 'lookalikes':
      return similarTo(country.code).length > 0
    case 'route':
      return country.continent !== 'territories' && canTravel(country.code)
    case 'shapes':
      return country.continent !== 'territories' && !NO_SHAPE.includes(country.code)
    case 'neighbours':
      return country.continent !== 'territories' && neighboursOf(country).length > 0
    default:
      return true
  }
}

/** Everything a quiz can ask about in these places. */
export function poolOf({ quiz, regions }: Pick<Setup, 'quiz' | 'regions'>): Country[] {
  return countriesIn(regions).filter((country) => fits(country, quiz))
}

/** In a knockout somebody drops out after this many questions, so with many players it doesn't take for ever. */
export const knockoutEvery = (players: number): number => (players > 3 ? 3 : 5)

interface DeckOptions {
  /** The same seed gives the same questions, for example to a friend. */
  seed?: string
  /** A knockout goes on until one of them is left. */
  players?: number
}

export function newDeck(setup: Setup, { seed, players = 2 }: DeckOptions = {}): string[] {
  const codes = poolOf(setup).map((c) => c.code)
  // Sorted, so the seed means the same whatever the order in the data.
  const deck = seed === undefined ? shuffle(codes) : shuffle(codes.sort(), seeded(seed))
  if (isKnockout(setup)) return deck.slice(0, knockoutEvery(players) * Math.max(1, players - 1))
  return hasRounds(setup.rules) && setup.length !== 'all' ? deck.slice(0, setup.length) : deck
}
