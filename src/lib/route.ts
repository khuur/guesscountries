import { COUNTRIES, countryByCode, type Country } from '../data/countries'
import { CONTINENTS } from './setup'

const CODES = new Set(COUNTRIES.map((c) => c.code))
/** Without places that are not in the game, such as French Guiana. */
export const neighboursOf = (country: Country): string[] => country.neighbours.filter((code) => CODES.has(code))

const nextTo = new Map(COUNTRIES.map((country) => [country.code, neighboursOf(country)]))
export const areNeighbours = (a: string, b: string): boolean => nextTo.get(a)?.includes(b) ?? false

const measured = new Map<string, Map<string, number>>()
/** How many borders lie between a country and every other one on the same land. */
function bordersFrom(code: string): Map<string, number> {
  const known = measured.get(code)
  if (known) return known
  const borders = new Map([[code, 0]])
  // The map keeps growing while it is read, nearest countries first.
  for (const [at, steps] of borders) {
    for (const next of nextTo.get(at)!) if (!borders.has(next)) borders.set(next, steps + 1)
  }
  measured.set(code, borders)
  return borders
}

/** The countries between two others on a shortest way, without the two. Always the same one. */
export function wayBetween(from: string, to: string): string[] {
  const borders = bordersFrom(to)
  const way: string[] = []
  let at = from
  while (borders.has(at) && borders.get(at)! > 1) {
    at = nextTo.get(at)!.find((next) => borders.get(next) === borders.get(at)! - 1)!
    way.push(at)
  }
  return way
}

/** Two countries in between at least, or it would be a question about neighbours. */
const NEAREST = 3
const FARTHEST = 6

/** Whether a trip can start here at all. */
export const canTravel = (code: string): boolean =>
  Math.max(...bordersFrom(code).values()) >= NEAREST && CONTINENTS.includes(countryByCode(code).continent as never)

/** Where a trip from this country goes: to one of the chosen places if it can. */
export function destinationOf(from: string, places: readonly string[], random: () => number): string {
  const far = [...bordersFrom(from)].filter(([, steps]) => steps >= NEAREST && steps <= FARTHEST).map(([code]) => code)
  const chosen = far.filter((code) => places.includes(code))
  const list = (chosen.length ? chosen : far).sort()
  return list[Math.floor(random() * list.length)]!
}
