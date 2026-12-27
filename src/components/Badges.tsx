import {
  CalendarCheck,
  CalendarDays,
  Crown,
  Earth,
  Flag,
  FlagTriangleRight,
  Flame,
  HeartPulse,
  Library,
  Medal,
  Star,
  Timer,
  Trophy,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect } from 'react'
import type { Strings } from '../i18n'
import { BADGES, type Badge } from '../lib/badges'

const ICONS: Partial<Record<Badge, LucideIcon>> = {
  streak10: Flame,
  streak25: Star,
  known50: Flag,
  known100: Library,
  knownAll: Crown,
  survivor: HeartPulse,
  sprinter: Timer,
  win: Medal,
  wins10: Trophy,
  daily: CalendarCheck,
  daily7: CalendarDays,
  territories: FlagTriangleRight,
}

const textOf = (t: Strings, badge: Badge) =>
  badge in t.badges.list
    ? t.badges.list[badge as keyof typeof t.badges.list]
    : t.badges.perfect(t.region[badge as keyof typeof t.region])

/** All badges, those still to be earned in grey. */
export function BadgeList({ t, badges }: { t: Strings; badges: Badge[] }) {
  return (
    <ul className="badges">
      {BADGES.map((badge) => {
        const Icon = ICONS[badge] ?? Earth
        const { name, text } = textOf(t, badge)
        return (
          <li key={badge} className={badges.includes(badge) ? 'earned' : undefined}>
            <Icon />
            <div>
              <b>{name}</b>
              <p>{text}</p>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

const SHOWN_MS = 6_000

/** A small note about new badges. It goes away by itself. */
export function NewBadges({ t, badges, onSeen }: { t: Strings; badges: Badge[]; onSeen: () => void }) {
  const some = badges.length > 0
  useEffect(() => {
    if (!some) return
    const id = setTimeout(onSeen, SHOWN_MS)
    return () => clearTimeout(id)
    // The time runs from the first one, whatever happens to the callback.
  }, [some, badges.length])
  return (
    <div className="toast-place" role="status">
      {some && (
        <div className="toast">
          <Medal />
          <div>
            <b>{t.badges.fresh}</b>
            <p>{badges.map((badge) => textOf(t, badge).name).join(', ')}</p>
          </div>
          <button type="button" className="icon-button" aria-label={t.close} onClick={onSeen}>
            <X />
          </button>
        </div>
      )}
    </div>
  )
}
