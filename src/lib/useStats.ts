import { useEffect, useRef, useState } from 'react'
import type { Game } from './game'
import { questionOf } from './question'
import { addGame, addResults, NO_STATS, type Outcome } from './stats'
import { loadStats, saveStats } from './storage'

/** Counts every answer once, as soon as it is given, so unfinished games count too. */
export function useStats(game: Game | null) {
  const [stats, setStats] = useState(loadStats)
  // What is already counted. A game that is over when it first shows up comes from storage. A game restored after a reload was counted before it.
  const counted = useRef({ id: game?.id, results: game?.results.length ?? 0, over: game?.phase === 'over' })
  const outcomes = useRef(new Set<string>())

  useEffect(() => {
    if (!game) return
    if (counted.current.id !== game.id) counted.current = { id: game.id, results: game.resumed, over: game.phase === 'over' }
    const { setup, deck } = game
    const fresh = game.results
      .map((result, i) => ({ ...result, topic: questionOf(setup, deck, i).topic }))
      .slice(counted.current.results)
      // When somebody else was first, it says nothing about what this player knows.
      .filter(({ beaten }) => !beaten)
    const finished = game.phase === 'over' && !counted.current.over
    counted.current = { id: game.id, results: game.results.length, over: game.phase === 'over' }
    if (!fresh.length && !finished) return
    setStats((old) => {
      const next = addResults(old, fresh, game.bestStreak)
      return finished ? addGame(next, game) : next
    })
  }, [game])

  useEffect(() => saveStats(stats), [stats])

  return {
    stats,
    addOutcome: (id: string, outcome: Outcome) => {
      if (outcomes.current.has(id)) return
      outcomes.current.add(id)
      setStats((old) => ({ ...old, versus: { ...old.versus, [outcome]: old.versus[outcome] + 1 } }))
    },
    reset: () => setStats(NO_STATS),
  }
}
