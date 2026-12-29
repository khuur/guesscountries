import { COUNTRIES } from '../data/countries'
import { restored, type Game, type Result } from './game'
import { seeded, shuffle } from './random'
import { CONTINENTS, isSetup, type Setup } from './setup'

export const DAILY_LENGTH = 10
export const DAILY_SETUP: Setup = { quiz: 'flags', regions: CONTINENTS, answer: 'type', rules: 'classic', length: 10 }

export interface Daily {
  /** The last day played, for example "2027-01-31", and its game. */
  date: string
  game: Game
  /** Finished days in a row, until and with the last finished one. */
  run: number
  /** The last finished day. */
  finished: string | null
}

/** The date where the player is. */
export function dayOf(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

/** So many days later, or earlier when negative. */
export function dayAfter(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number) as [number, number, number]
  return dayOf(new Date(year, month - 1, date + days))
}
export const dayBefore = (day: string): string => dayAfter(day, -1)

/** How many earlier days can still be played. */
export const ARCHIVE_DAYS = 30

const LATE = 'late-'
/** A challenge started on a later day than its own. It counts for everything but the days in a row. */
export const isLate = (id: string): boolean => id.startsWith(LATE)
export const dailyId = (day: string, today: string): string => (day === today ? `daily-${day}` : LATE + day)

/** Every daily game of the last weeks, by its day. */
export type Archive = Record<string, Game>

/** Today first. */
export const archiveDays = (today: string): string[] => Array.from({ length: ARCHIVE_DAYS + 1 }, (_, i) => dayAfter(today, -i))

export function checkArchive(saved: unknown, today = dayOf(new Date())): Archive {
  if (typeof saved !== 'object' || saved === null) return {}
  const days = archiveDays(today)
  const games = Object.entries(saved as Archive).flatMap(([date, game]) => {
    const good = days.includes(date) && checkDaily({ date, game, run: 0, finished: null })
    return good ? [[date, good.game] as const] : []
  })
  return Object.fromEntries(games)
}

/** The same flags for everybody on the same day. */
export function dailyDeck(day: string): string[] {
  const codes = COUNTRIES.filter((c) => c.continent !== 'territories').map((c) => c.code)
  return shuffle(codes.sort(), seeded(`daily ${day}`)).slice(0, DAILY_LENGTH)
}

/** What was saved, if it can still be used. */
export function checkDaily(saved: unknown): Daily | null {
  const daily = saved as Daily | null
  if (!daily?.game || typeof daily.date !== 'string' || !isSetup(daily.game.setup)) return null
  if (!Array.isArray(daily.game.results) || daily.game.deck?.length !== DAILY_LENGTH) return null
  return { ...daily, game: restored(daily.game) }
}

/** After every answer: the game itself, and the days in a row once it is over. */
export function saveDay(old: Daily | null, game: Game): Daily {
  const date = game.daily!
  const base = { date, game, run: old?.run ?? 0, finished: old?.finished ?? null }
  if (game.phase !== 'over' || base.finished === date) return base
  return { ...base, run: base.finished === dayBefore(date) ? base.run + 1 : 1, finished: date }
}

const square = ({ correct, tries, hints }: Result): string =>
  !correct ? '🟥' : tries === 1 && !hints.length ? '🟩' : '🟨'

/** One square for each flag: green at once, yellow with help or more tries, red missed. */
export const squares = (results: Result[]): string => results.map(square).join('')
