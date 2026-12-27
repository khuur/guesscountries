import { useEffect, useState } from 'react'
import { BADGES, earned, type Badge } from './badges'
import type { Game } from './game'
import type { Stats } from './stats'
import { loadBadges, saveBadges } from './storage'

/** Badges stay once they are earned, also when a country is missed later. */
export function useBadges(stats: Stats, game: Game | null, run: number) {
  // Null on the first visit after badges were added: those earned before come without a fuss.
  const [badges, setBadges] = useState<Badge[] | null>(loadBadges)
  const [fresh, setFresh] = useState<Badge[]>([])

  useEffect(() => {
    const now = earned({ stats, game, run })
    const added = now.filter((badge) => !badges?.includes(badge))
    if (badges && !added.length) return
    setBadges(BADGES.filter((badge) => badges?.includes(badge) || now.includes(badge)))
    if (badges) setFresh((old) => [...old, ...added])
  }, [stats, game, run, badges])

  useEffect(() => {
    if (badges) saveBadges(badges)
  }, [badges])

  return {
    badges: badges ?? [],
    /** Earned just now, until the player has seen them. */
    fresh,
    seen: () => setFresh([]),
    reset: () => {
      setBadges([])
      setFresh([])
    },
  }
}
