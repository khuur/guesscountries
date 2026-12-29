import { COUNTRIES, type Country } from '../data/countries'

/** Whether to compare with the names of countries or of their capitals. */
export type Named = 'flags' | 'capitals'

/** Lower case, without accents, spaces, punctuation or a leading "the". */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, 'd')
    .replace(/ø/g, 'o')
    .replace(/&/g, ' and ')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9]/g, '')
}

/** Edit distance where swapping two adjacent letters counts as one edit. */
export function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => {
    const row = new Array<number>(b.length + 1).fill(0)
    row[0] = i
    return row
  })
  for (let j = 0; j <= b.length; j++) d[0]![j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, d[i - 2]![j - 2]! + 1)
      }
      d[i]![j] = best
    }
  }
  return d[a.length]![b.length]!
}

function allowedTypos(name: string): number {
  if (name.length < 5) return 0
  return name.length < 9 ? 1 : 2
}

export function acceptedNames(country: Country, quiz: Named): string[] {
  return quiz !== 'capitals'
    ? [country.name.en, country.name.sl, ...(country.aliases ?? [])]
    : [country.capital.en, country.capital.sl, ...(country.capitalAliases ?? [])]
}

const answersFor = (quiz: Named) =>
  COUNTRIES.map((country) => ({ country, names: acceptedNames(country, quiz).map(normalize) }))
const ANSWERS = { flags: answersFor('flags'), capitals: answersFor('capitals') }

export interface Match {
  country: Country
  /** False when the answer was accepted despite a typo. */
  exact: boolean
}

/**
 * Finds the country the player meant by its name, or by its capital in the capitals quiz.
 * Both languages work. Returns null when nothing is close
 * enough, or when a typo is equally close to two countries (e.g. "Slovania").
 * `expected` are the right answers: two capitals can have the same name, such as Kingston.
 */
export function identify(text: string, quiz: Named, expected: readonly Country[] = []): Match | null {
  const input = normalize(text)
  if (!input) return null

  const same = ANSWERS[quiz].filter((a) => a.names.includes(input))
  const exact = same.find((a) => expected.includes(a.country)) ?? same[0]
  if (exact) return { country: exact.country, exact: true }

  let best: Country | null = null
  let bestDistance = Infinity
  let tie = false
  for (const { country, names } of ANSWERS[quiz]) {
    for (const name of names) {
      const dist = distance(input, name)
      if (dist > allowedTypos(name)) continue
      if (dist < bestDistance) {
        best = country
        bestDistance = dist
        tie = false
      } else if (dist === bestDistance && country !== best) {
        tie = true
      }
    }
  }
  return best && !tie ? { country: best, exact: false } : null
}
