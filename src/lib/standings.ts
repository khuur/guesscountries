import { TEAMS, type Player, type Progress, type Room, type Team } from './lobby'
import { limitsOf } from './setup'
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
      const { round, ...progress } = mine ?? { round: null }
      const current = { ...player, ...(me && round === room.round && progress), me }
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

type Competitor = Pick<Standing, 'id' | 'score' | 'finished' | 'side'>

export interface TeamScore {
  team: Team
  /** The average of its players, so three can play against two. */
  score: number
  players: number
}

/** Both teams, the better first. Empty in a game without teams. */
export function teamScores(players: readonly Competitor[]): TeamScore[] {
  if (players.every(({ side }) => side === null)) return []
  return TEAMS.map((team) => {
    const scores = players.filter(({ side }) => side === team).map(({ score }) => score)
    const sum = scores.reduce((a, b) => a + b, 0)
    return { team, players: scores.length, score: scores.length ? Math.round(sum / scores.length) : 0 }
  }).sort((a, b) => b.score - a.score)
}

/** Who won a round that is over. Null for a draw, or when there was nobody to beat. */
export function winnerOf(players: readonly Competitor[]): { player: string } | { team: Team } | null {
  const finished = players.filter((player) => player.finished)
  const teams = teamScores(finished)
  if (teams.length) {
    const [first, second] = teams as [TeamScore, TeamScore]
    return first.players && second.players && first.score > second.score ? { team: first.team } : null
  }
  if (finished.length < 2) return null
  const best = Math.max(...finished.map(({ score }) => score))
  const winners = finished.filter(({ score }) => score === best)
  return winners.length === 1 ? { player: winners[0]!.id } : null
}

export const hasTeams = (room: Pick<Room, 'setup'>): boolean => limitsOf(room.setup).teams

/** Null when there was nobody to beat, for example because the others left early. */
export function outcomeOf(standings: Standing[]): Outcome | null {
  const finished = standings.filter((player) => player.finished)
  const me = finished.find((player) => player.me)
  if (!me || finished.length < 2 || !isDecided(standings)) return null
  const teams = teamScores(finished)
  if (teams.length) {
    if (!teams.every(({ players }) => players)) return null
    const winner = winnerOf(standings)
    return !winner ? 'draw' : 'team' in winner && winner.team === me.side ? 'win' : 'loss'
  }
  const best = Math.max(...finished.map(({ score }) => score))
  if (me.score < best) return 'loss'
  return finished.filter(({ score }) => score === best).length > 1 ? 'draw' : 'win'
}
