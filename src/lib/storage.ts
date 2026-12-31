import type { Lang } from '../data/countries'
import { DEFAULT_SETUP, isSetup, QUIZZES, setupOf, tidy, type Setup } from './setup'
import { BADGES, type Badge } from './badges'
import { checkArchive, checkDaily, type Archive, type Daily } from './daily'
import type { Options } from './options'

/** How big the letters can be, see Settings. */
export const TEXT_SIZES = ['normal', 'small', 'smaller'] as const
export type TextSize = (typeof TEXT_SIZES)[number]
import { NO_STATS, type Stats } from './stats'
import type { ThemeChoice } from './theme'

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
  // Before they were counted, the best scores at least say which games were played.
  const played = Array.isArray(saved.quizzes) ? saved.quizzes : Object.keys(loadBests()).map((key) => setupOf(key)?.quiz)
  const quizzes = QUIZZES.filter((quiz) => played.includes(quiz))
  return { ...NO_STATS, ...saved, quizzes }
}
export const saveStats = (stats: Stats) => write(local, 'stats', stats)

export function loadSetup(): Setup {
  const saved = read(local, 'setup')
  if (isSetup(saved)) return tidy(saved)
  // Until there were more than two continents, only one region could be chosen.
  const region = isObject(saved) ? saved.region : null
  const old = { ...(saved as object), regions: region === 'all' ? ['europe', 'asia'] : [region] }
  return isSetup(old) ? old : DEFAULT_SETUP
}
export const saveSetup = (setup: Setup) => write(local, 'setup', setup)

/** The kinds of questions that were already explained to the player: "type", "pin", or a quiz of its own. */
export function loadKnown(): string[] {
  const saved = read(local, 'known')
  return Array.isArray(saved) ? (saved as string[]) : []
}
export const saveKnown = (known: string[]) => write(local, 'known', known)

/** Tells this device apart on the daily board, without saying who it is. */
export function playerId(): string {
  const saved = read(local, 'player')
  if (typeof saved === 'string' && /^[a-z0-9]{8,40}$/.test(saved)) return saved
  const fresh = Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => (n % 36).toString(36)).join('')
  write(local, 'player', fresh)
  return fresh
}

/** The last day this device wrote a name on the daily board. */
export const loadBoardDay = (): string | null => {
  const saved = read(local, 'board')
  return typeof saved === 'string' ? saved : null
}
export const saveBoardDay = (day: string) => write(local, 'board', day)

export function loadName(): string {
  const saved = read(local, 'name')
  return typeof saved === 'string' ? saved : ''
}
export const saveName = (name: string) => write(local, 'name', name)

/** A room the player opened or joined, to find it again on the page of rooms. */
export interface MyRoom {
  code: string
  /** How many were in it the last time. */
  players: number
  at: number
}
const KEPT_ROOMS = 6

export function loadMyRooms(): MyRoom[] {
  const saved = read(local, 'rooms')
  if (!Array.isArray(saved)) return []
  return saved
    .filter((room): room is MyRoom => typeof room?.code === 'string' && typeof room.players === 'number' && typeof room.at === 'number')
    .slice(0, KEPT_ROOMS)
}

export function rememberRoom(code: string, players: number): void {
  const others = loadMyRooms().filter((room) => room.code !== code)
  write(local, 'rooms', [{ code, players, at: Date.now() }, ...others].slice(0, KEPT_ROOMS))
}

export function forgetRoom(code: string): MyRoom[] {
  const left = loadMyRooms().filter((room) => room.code !== code)
  write(local, 'rooms', left)
  return left
}

/** A game with friends survives a reload of the tab. Phones often reload tabs after switching apps. */
export const loadVersus = <T>(): T | null => read(session, 'versus') as T | null
export const saveVersus = (value: unknown) => write(session, 'versus', value)

export const loadDaily = (): Daily | null => checkDaily(read(local, 'daily'))
export const saveDaily = (daily: Daily | null) => write(local, 'daily', daily)

/** With the last game from before there was an archive. */
export function loadArchive(): Archive {
  const last = loadDaily()
  return { ...(last && checkArchive({ [last.date]: last.game })), ...checkArchive(read(local, 'archive')) }
}
export const saveArchive = (archive: Archive) => write(local, 'archive', archive)

export function loadBadges(): Badge[] | null {
  const saved = read(local, 'badges')
  return Array.isArray(saved) ? BADGES.filter((badge) => saved.includes(badge)) : null
}
export const saveBadges = (badges: Badge[]) => write(local, 'badges', badges)

/** Like the device, until the player chooses. */
export function loadTheme(): ThemeChoice {
  const saved = read(local, 'theme')
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}
export const saveTheme = (theme: ThemeChoice) => write(local, 'theme', theme === 'system' ? null : theme)

/** Only what the player has changed. */
export function loadOptions(): Partial<Options> {
  const saved = read(local, 'options')
  if (!isObject(saved)) return {}
  const names = ['sound', 'vibration', 'animations', 'confetti'] as const
  const switches = Object.fromEntries(names.filter((name) => typeof saved[name] === 'boolean').map((name) => [name, saved[name]]))
  return TEXT_SIZES.includes(saved.text as TextSize) ? { ...switches, text: saved.text as TextSize } : switches
}
export const saveOptions = (options: Partial<Options>) => write(local, 'options', options)
