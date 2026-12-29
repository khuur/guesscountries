import { newDeck } from './deck'
import type { Game, Rival } from './game'
import { MAX_NAME } from './lobby'
import { hash } from './random'
import { setupOf, type Setup } from './setup'

/** A link that asks a friend to play the same questions. Everything is in the link, nothing is stored. */
export interface Challenge {
  setup: Setup
  seed: string
  rival: Rival
}

const PARAMETER = 'challenge'

const encode = (text: string): string =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
const decode = (text: string): string =>
  new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (ch) => ch.charCodeAt(0)))

/** Changes when the questions do, for example after a country was added. */
const checkOf = (setup: Setup, seed: string): number => hash(newDeck(setup, { seed }).join())

/** Null for games with questions that can't be repeated, such as practice. */
export function challengeLink(game: Game, name: string, origin: string): string | null {
  const { setup, seed, score, results, bestKey: key } = game
  if (!seed || !key || setup.rules === 'versus') return null
  const right = results.filter(({ correct }) => correct).length
  const data = [name.slice(0, MAX_NAME), key, seed, score, right, results.length, checkOf(setup, seed)]
  return `${origin}/?${PARAMETER}=${encode(JSON.stringify(data))}`
}

const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0

/** What a friend has sent. Null when there is no challenge in the address, "broken" when it can't be played any more. */
export function readChallenge(search: string): Challenge | 'broken' | null {
  const text = new URLSearchParams(search).get(PARAMETER)
  if (text === null) return null
  try {
    const [name, key, seed, score, right, total, check] = JSON.parse(decode(text)) as unknown[]
    const setup = typeof key === 'string' ? setupOf(key) : null
    if (typeof name !== 'string' || typeof seed !== 'string' || !setup || setup.rules === 'versus') return 'broken'
    if (!isCount(score) || !isCount(right) || !isCount(total) || check !== checkOf(setup, seed)) return 'broken'
    const clean = name.replace(/\p{C}/gu, '').trim().slice(0, MAX_NAME)
    return { setup, seed, rival: { name: clean || '?', score, right, total } }
  } catch {
    return 'broken'
  }
}
