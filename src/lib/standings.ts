import type { Player, Progress, Room } from './lobby'
import type { Outcome } from './stats'

export interface Standing extends Player {
  me: boolean
  /** Left the lobby, or was not heard from for minutes. */
  left: boolean
  finished: boolean
  /** Players with the same score share a place. */
  place: number
}

/** Players of a round who are no longer in the lobby stay in its results. */
export function keepLeavers(old: Player[], round: number, next: Room): Player[] {
  if (round !== next.round) return []
  return old.filter((player) => player.playing && !next.players.some(({ id }) => id === player.id))
}

/** Everybody playing this round, the best score first. */
export function standingsOf(room: Room, leavers: Player[], mine: Progress | null): Standing[] {
  const players = [
    ...room.players.map((player) => ({ ...player, left: false })),
    ...leavers.map((player) => ({ ...player, left: true })),
  ]
    .filter(({ playing }) => playing)
    .map((player) => {
      const me = player.id === room.you
      // The server hears about a move a moment later than the player sees it.
      const latest = me && mine?.round === room.round ? { results: mine.results, score: mine.score } : {}
      const current = { ...player, ...latest, me }
      return { ...current, finished: current.results.length >= room.deck.length }
    })
    .sort((a, b) => b.score - a.score)
  return players.map((player) => ({
    ...player,
    place: 1 + players.filter(({ score }) => score > player.score).length,
  }))
}

/** Nobody still in the lobby has questions left. */
export const isDecided = (standings: Standing[]): boolean => standings.every(({ finished, left }) => finished || left)

/** Null when there was nobody to beat, for example because the others left early. */
export function outcomeOf(standings: Standing[]): Outcome | null {
  const finished = standings.filter((player) => player.finished)
  const me = finished.find((player) => player.me)
  if (!me || finished.length < 2 || !isDecided(standings)) return null
  const best = Math.max(...finished.map(({ score }) => score))
  if (me.score < best) return 'loss'
  return finished.filter(({ score }) => score === best).length > 1 ? 'draw' : 'win'
}
