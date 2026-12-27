import { COUNTRIES, type Country } from '../data/countries'
import { hasRounds, type Continent, type Setup } from './setup'

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

export function countriesIn(regions: readonly Continent[]): Country[] {
  return COUNTRIES.filter((c) => regions.includes(c.continent))
}

export function newDeck(setup: Setup): string[] {
  const deck = shuffle(countriesIn(setup.regions).map((c) => c.code))
  return hasRounds(setup.rules) && setup.length !== 'all' ? deck.slice(0, setup.length) : deck
}
