// Shared by the browser and the Netlify function in netlify/functions/lobby.mts.

import type { Boost, HintKind } from './game'
import type { Setup } from './setup'

export interface Progress {
  round: number
  /** One entry per finished question, true for a correct answer. */
  results: boolean[]
  /** For the same questions: the points, how many answers the player tried, and which hints they used. */
  points: number[]
  tries: number[]
  hints: HintKind[][]
  score: number
}

export type Team = 0 | 1
export const TEAMS: Team[] = [0, 1]

/** Quick reactions, shown to everybody for a few seconds. */
export const REACTIONS = ['clap', 'laugh', 'wow'] as const
export interface Reaction {
  kind: (typeof REACTIONS)[number]
  /** Counts up, so the same one can be sent again. */
  n: number
}

/** A message in the chat of a room. Every player keeps their last few, so nobody writes over the others. */
export interface Said {
  /** Counts up, so a message sent twice is kept once. */
  n: number
  text: string
  /** When the server got it, by its clock. */
  at: number
}
export const MAX_SAID = 200
/** How many of their own messages each player keeps in the room. */
export const KEPT_SAID = 8

export interface Player {
  id: string
  name: string
  /** Not heard from for a while. They may be offline or in another app. */
  away: boolean
  /** False for somebody who came in after the round had started. They play the next one. */
  playing: boolean
  /** Has pressed the button that they are ready for the next game. */
  ready: boolean
  results: boolean[]
  /** Empty for players with an older version of the page. */
  points: number[]
  tries: number[]
  hints: HintKind[][]
  score: number
  /** The team for the next game. */
  team: Team
  /** The team in the current one. Null when it is played without teams. */
  side: Team | null
  /** Help from the leader, for the next game. */
  boost: Boost | null
  /** Games won in this room without teams. */
  wins: number
  reaction: Reaction | null
  /** The newest messages of the player, the oldest first. Missing from older servers. */
  said?: Said[]
  /** In a knockout: after which cut the player was out. Null while they are in. */
  out: number | null
}

/** What the server decides during a game. Only in games where it has to. */
export interface Live {
  /** The question everybody is at, when all get them together. The number of questions when it is over. */
  index: number
  /** Milliseconds until that question starts. */
  opensIn: number
  /** Who was first, for each question that is over. */
  winners: (string | null)[]
  /** How often somebody had to drop out, or everybody was equal. */
  cuts: number
  /** Questions before each cut. 0 when nobody drops out. */
  every: number
}

export type Champion = { player: string } | { team: Team }

/** A tournament: the first to win this many games. */
export interface Tournament {
  target: number
  wins: Record<string, number>
  teamWins: [number, number]
  champion: Champion | null
}

/** What the leader decides about the room itself. */
export interface RoomOptions {
  /** Whether everybody sees it in the list of open rooms. Otherwise people need the code. */
  listed: boolean
  /** Whether people may watch without playing. */
  spectators: boolean
}

export interface Room extends RoomOptions {
  code: string
  /** Everybody in the lobby, in the order they came. */
  players: Player[]
  /** The id of the player this answer is for. */
  you: string
  /** The id of the player who chooses the games and starts them. */
  leader: string
  /** What will be played next. Everybody sees it while the leader is choosing. */
  next: Setup
  /** 0 until the first game starts. Each game is a new round in the same lobby. */
  round: number
  /** The game of this round. */
  setup: Setup
  deck: string[]
  /** Games won by each team in this room. */
  teamWins: [number, number]
  /** Milliseconds until the round starts, by the server's clock. */
  startsIn: number
  live: Live | null
  cup: Tournament | null
  /** Pages that only watch the room right now. Missing from older servers. */
  watching?: number
}

export type LobbyRequest =
  | ({ action: 'create'; name: string; setup: Setup } & RoomOptions)
  | { action: 'join'; name: string }
  /** `ready` is the round after which the player is ready for the next one. Left out, it stays as it was. */
  | {
      action: 'sync'
      token: string
      progress: Progress | null
      ready?: number | null
      reaction?: Reaction | null
      /** A message for the chat, sent again until the room has it. */
      say?: { n: number; text: string } | null
    }
  /** Players choose their own team. The leader can also move the others. */
  | { action: 'team'; token: string; player: string; team: Team }
  /** Only for the leader: */
  | { action: 'boost'; token: string; player: string; boost: Boost | null }
  | { action: 'lead'; token: string; player: string }
  | { action: 'remove'; token: string; player: string }
  | { action: 'choose'; token: string; setup: Setup }
  | ({ action: 'options'; token: string } & RoomOptions)
  | { action: 'start'; token: string; round: number; setup: Setup; deck: string[] }
  | { action: 'leave'; token: string }
  /** Looks on without taking a seat. The answer has no token and nobody in it is "you". */
  /** `viewer` is the same for one page all the time it watches, so it is counted once. */
  | { action: 'watch'; viewer?: string }

/** A room in the list of open rooms. */
export interface OpenRoom {
  code: string
  leader: string
  players: number
  /** What is being played, or what comes next. */
  setup: Setup
  /** How far the fastest player is. Null between games. */
  question: number | null
  length: number
  spectators: boolean
}

export type LobbyError = 'taken' | 'missing' | 'full' | 'closed' | 'removed' | 'unwatched' | 'invalid'
export type LobbyReply = { room: Room; token: string } | { error: LobbyError }

export const MAX_PLAYERS = 10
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
