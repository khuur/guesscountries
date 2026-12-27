import type { Lang } from '../data/countries'
import { DEFAULT_SETUP, isSetup, type Setup } from './setup'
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
  return isObject(saved) ? (saved as Bests) : {}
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
  return isSetup(saved) ? saved : DEFAULT_SETUP
}
export const saveSetup = (setup: Setup) => write(local, 'setup', setup)

export function loadName(): string {
  const saved = read(local, 'name')
  return typeof saved === 'string' ? saved : ''
}
export const saveName = (name: string) => write(local, 'name', name)

/** A 1 v 1 game survives a reload of the tab. Phones often reload tabs after switching apps. */
export const loadVersus = <T>(): T | null => read(session, 'versus') as T | null
export const saveVersus = (value: unknown) => write(session, 'versus', value)
