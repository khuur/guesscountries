import { ASIA } from './asia'
import { EUROPE } from './europe'

export type Lang = 'en' | 'sl'
export type Localized = Record<Lang, string>
export type Continent = 'europe' | 'asia'

export interface Country {
  /** ISO 3166-1 alpha-2 code in lower case. Also the flag's file name in flag-icons. */
  code: string
  continent: Continent
  name: Localized
  capital: Localized
  /** Other spellings to accept. Case, accents and spaces are ignored already. */
  aliases?: string[]
  capitalAliases?: string[]
  /** Codes of the countries it shares a land border with. */
  neighbours: string[]
  /** Hints. The first must not contain the country's name, the second neither of the names. */
  fact: Localized
  capitalFact: Localized
}

export const COUNTRIES: Country[] = [...EUROPE, ...ASIA]

/** Neighbours that are not in the game yet. Remove an entry once its country is added. */
export const EXTRA_NAMES: Record<string, Localized> = {
  eg: { en: 'Egypt', sl: 'Egipt' },
  ma: { en: 'Morocco', sl: 'Maroko' },
  pg: { en: 'Papua New Guinea', sl: 'Papua Nova Gvineja' },
}

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]))

export function countryByCode(code: string): Country {
  const country = BY_CODE.get(code)
  if (!country) throw new Error(`Unknown country code: ${code}`)
  return country
}

export function nameOf(code: string, lang: Lang): string {
  const name = BY_CODE.get(code)?.name ?? EXTRA_NAMES[code]
  if (!name) throw new Error(`No name for country code: ${code}`)
  return name[lang]
}
