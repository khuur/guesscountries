import type { Lang } from '../data/countries'
import { DEFAULT_SETUP, isSetup, type Answer, type Setup } from './setup'
import { NO_STATS, type Stats } from './stats'

export type Bests = Record<string, number>

const PREFIX = 'guess-countries:'

// Storage can be unavailable (private mode, blocked cookies). The game works without it.
function read(storage: () => Storage, key: string): unknown {
  try {
    return JSON.parse(storage().getItem(PREFIX + key) ?? 'null')
  } catch {
    return null
  }
}

function write(storage: () => Storage, key: string, value: unknown): void {
  try {
    if (value === null) storage().removeItem(PREFIX + key)
    else storage().setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Not saved, nothing else to do.
  }
}

const local = () => localStorage
const session = () => sessionStorage
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function loadLang(): Lang {
  // The first version stored the language as plain text, not as JSON.
  let saved: unknown = read(local, 'lang')
  try {
    saved ??= localStorage.getItem(`${PREFIX}lang`)
  } catch {
    // No storage.
  }
  if (saved === 'en' || saved === 'sl') return saved
  return navigator.language.toLowerCase().startsWith('sl') ? 'sl' : 'en'
}
export const saveLang = (lang: Lang) => write(local, 'lang', lang)

export function loadBests(): Bests {
  const saved = read(local, 'bests')
  if (!isObject(saved)) return {}
  // "All" used to mean Europe and Asia.
  return Object.fromEntries(
    Object.entries(saved as Bests).map(([key, score]) => [key.replace(/^(flags|capitals)-all-/, '$1-europe+asia-'), score]),
  )
}
export const saveBests = (bests: Bests) => write(local, 'bests', bests)

export function loadStats(): Stats {
  const saved = read(local, 'stats')
  if (!isObject(saved) || !isObject(saved.tallies) || !isObject(saved.versus)) return NO_STATS
  return { ...NO_STATS, ...saved }
}
export const saveStats = (stats: Stats) => write(local, 'stats', stats)

export function loadSetup(): Setup {
  const saved = read(local, 'setup')
  if (isSetup(saved)) return saved
  // Until there were more than two continents, only one region could be chosen.
  const region = isObject(saved) ? saved.region : null
  const old = { ...(saved as object), regions: region === 'all' ? ['europe', 'asia'] : [region] }
  return isSetup(old) ? old : DEFAULT_SETUP
}
export const saveSetup = (setup: Setup) => write(local, 'setup', setup)

/** The ways of answering that were already explained to the player. */
export function loadKnown(): Answer[] {
  const saved = read(local, 'known')
  return Array.isArray(saved) ? (saved as Answer[]) : []
}
export const saveKnown = (known: Answer[]) => write(local, 'known', known)

export function loadName(): string {
  const saved = read(local, 'name')
  return typeof saved === 'string' ? saved : ''
}
export const saveName = (name: string) => write(local, 'name', name)

/** A game with friends survives a reload of the tab. Phones often reload tabs after switching apps. */
export const loadVersus = <T>(): T | null => read(session, 'versus') as T | null
export const saveVersus = (value: unknown) => write(session, 'versus', value)
