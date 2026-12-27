import { COUNTRIES, type Country } from '../data/countries'
import { similarTo } from '../data/flags'
import { shuffle } from './random'
import { hasRounds, type Quiz, type Region, type Setup } from './setup'

export { shuffle }

/** Too small or too scattered to know them by their outline. The others are in src/data/outlines.json. */
export const NO_SHAPE = 'ad ag bb bh bs cv dm fm gd ki kn lc li mc mh mt mu mv nr pw sb sc sg sm st to tv va vc vu'.split(' ')

export function countriesIn(regions: readonly Region[]): Country[] {
  return COUNTRIES.filter((c) => regions.includes(c.continent))
}

const CODES = new Set(COUNTRIES.map((c) => c.code))
/** Without places that are not in the game, such as French Guiana. */
export const neighboursOf = (country: Country): string[] => country.neighbours.filter((code) => CODES.has(code))

function fits(country: Country, quiz: Quiz): boolean {
  switch (quiz) {
    case 'lookalikes':
      return similarTo(country.code).length > 0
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

export function newDeck(setup: Setup): string[] {
  const deck = shuffle(poolOf(setup).map((c) => c.code))
  return hasRounds(setup.rules) && setup.length !== 'all' ? deck.slice(0, setup.length) : deck
}
