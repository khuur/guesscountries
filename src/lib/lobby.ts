// Shared by the browser and the Netlify function in netlify/functions/lobby.mts.

import type { Setup } from './setup'

export type Slot = 'host' | 'guest'

export interface Progress {
  round: number
  /** One entry per finished question, true for a correct answer. */
  results: boolean[]
  score: number
}

export interface Opponent {
  name: string
  /** Not heard from for a while. They may be offline or in another app. */
  away: boolean
  results: boolean[]
  score: number
}

export interface Room {
  code: string
  slot: Slot
  setup: Setup
  /** 0 until the host starts the first game. A rematch is a new round. */
  round: number
  deck: string[]
  /** Milliseconds until the round starts, by the server's clock. */
  startsIn: number
  opponent: Opponent | null
}

export type LobbyRequest =
  | { action: 'create'; name: string; setup: Setup }
  | { action: 'join'; name: string }
  | { action: 'sync'; token: string; progress: Progress | null }
  | { action: 'start'; token: string; round: number; deck: string[] }
  | { action: 'leave'; token: string }

export type LobbyError = 'taken' | 'missing' | 'full' | 'closed' | 'invalid'
export type LobbyReply = { room: Room; token: string } | { error: LobbyError }

export const MIN_CODE = 3
export const MAX_CODE = 40
export const MAX_NAME = 20
export const MAX_DECK = 300

/** "Modri Medved!" and "modri-medved" are the same lobby. */
export function normalizeCode(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, MAX_CODE)
    .replace(/^-+|-+$/g, '')
}
