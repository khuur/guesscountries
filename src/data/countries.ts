import type { Region } from '../lib/setup'
import { AFRICA } from './africa'
import { ASIA } from './asia'
import { EUROPE } from './europe'
import { NORTH_AMERICA } from './north-america'
import { OCEANIA } from './oceania'
import { SOUTH_AMERICA } from './south-america'
import { TERRITORIES } from './territories'

export type Lang = 'en' | 'sl'
export type Localized = Record<Lang, string>

export interface Country {
  /** ISO 3166-1 alpha-2 code in lower case. Also the flag's file name in flag-icons. */
  code: string
  /** Where it belongs in the game. The territories have a group of their own. */
  continent: Region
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

export const COUNTRIES: Country[] = [
  ...EUROPE,
  ...ASIA,
  ...AFRICA,
  ...NORTH_AMERICA,
  ...SOUTH_AMERICA,
  ...OCEANIA,
  ...TERRITORIES,
]

/** Neighbours that are not countries themselves, but are a hint worth giving. */
export const EXTRA_NAMES: Record<string, Localized> = {
  gf: { en: 'French Guiana', sl: 'Francoska Gvajana' },
}

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]))

export const isKnown = (code: string): boolean => BY_CODE.has(code)

export function countryByCode(code: string): Country {
  const country = BY_CODE.get(code)
  if (!country) throw new Error(`Unknown country code: ${code}`)
  return country
}

/** The name in the player's language, followed by the international one if that is different. */
export function fullName(name: Localized, lang: Lang): string {
  return lang === 'en' || name.en === name[lang] ? name[lang] : `${name[lang]} (${name.en})`
}

export function nameOf(code: string, lang: Lang): string {
  const name = BY_CODE.get(code)?.name ?? EXTRA_NAMES[code]
  if (!name) throw new Error(`No name for country code: ${code}`)
  return name[lang]
}
