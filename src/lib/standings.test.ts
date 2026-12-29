import { expect, it } from 'vitest'
import type { Player, Room } from './lobby'
import { DEFAULT_SETUP } from './setup'
import { isDecided, keepLeavers, outcomeOf, standingsOf, teamScores, winnerOf } from './standings'

const player = (id: string, score: number, answered: number): Player => ({
  id,
  name: id,
  away: false,
  playing: true,
  ready: false,
  results: Array.from({ length: answered }, () => true),
  points: [],
  tries: [],
  hints: [],
  score,
  team: 0,
  side: null,
  boost: null,
  wins: 0,
  reaction: null,
  out: null,
})
const room = (...players: Player[]): Room => ({
  code: 'fox',
  players,
  you: 'me',
  leader: 'me',
  next: DEFAULT_SETUP,
  setup: DEFAULT_SETUP,
  round: 1,
  deck: ['si', 'hr'],
  teamWins: [0, 0],
  startsIn: 0,
  listed: true,
  spectators: true,
  live: null,
  cup: null,
})

it('ranks players and lets equal scores share a place', () => {
  const standings = standingsOf(room(player('me', 0, 0), player('a', 200, 2), player('b', 90, 2)), [], {
    round: 1,
    score: 200,
    results: [true, true],
    points: [],
    tries: [],
    hints: [],
  })
  expect(standings.map(({ id, place }) => [id, place])).toEqual([['me', 1], ['a', 1], ['b', 3]])
  expect(outcomeOf(standings)).toBe('draw')
})

it('waits for everybody who is still in the lobby', () => {
  const now = room(player('me', 100, 2), player('a', 300, 1))
  expect(isDecided(standingsOf(now, [], null))).toBe(false)
  expect(outcomeOf(standingsOf(now, [], null))).toBeNull()
  // Left before the end, so there is nobody to beat.
  const left = standingsOf(room(player('me', 100, 2)), [player('a', 300, 1)], null)
  expect(isDecided(left)).toBe(true)
  expect(outcomeOf(left)).toBeNull()
})

it('keeps the results of players who leave after the end', () => {
  const before = [player('me', 100, 2), player('a', 300, 2)]
  const leavers = keepLeavers(before, 1, room(before[0]!))
  expect(leavers.map(({ id }) => id)).toEqual(['a'])
  expect(outcomeOf(standingsOf(room(before[0]!), leavers, null))).toBe('loss')
  expect(keepLeavers(before, 1, { ...room(before[0]!), round: 2 })).toEqual([])
  expect(keepLeavers(leavers, 1, room(...before))).toEqual([])
})

it('compares the averages of two teams', () => {
  const teams = room(
    { ...player('me', 100, 2), side: 0 },
    { ...player('a', 400, 2), side: 0 },
    { ...player('b', 300, 2), side: 1 },
  )
  const standings = standingsOf(teams, [], null)
  expect(teamScores(standings).map(({ team, score }) => [team, score])).toEqual([[1, 300], [0, 250]])
  expect(winnerOf(standings)).toEqual({ team: 1 })
  expect(outcomeOf(standings)).toBe('loss')
  expect(teamScores(standingsOf(room(player('me', 1, 2)), [], null))).toEqual([])
})
