import { Check, Medal, X } from 'lucide-react'
import { useEffect } from 'react'
import type { Strings } from '../i18n'
import { BADGE_GROUPS, nearest, type Badge, type Progress } from '../lib/badges'
import { Fold } from './Fold'

const textOf = (t: Strings, badge: Badge) =>
  badge in t.badges.list
    ? t.badges.list[badge as keyof typeof t.badges.list]
    : t.badges.perfect(t.region[badge as keyof typeof t.region])

const NEAR = 3

function Line({ t, badge, earned, progress }: { t: Strings; badge: Badge; earned: boolean; progress?: Progress }) {
  const { name, text } = textOf(t, badge)
  return (
    <li className={earned ? 'earned' : undefined}>
      <span className="badge-box">{earned && <Check />}</span>
      <div>
        <b>{name}</b>
        <p>{text}</p>
        {!earned && progress && progress.value > 0 && (
          <p className="badge-progress">
            <i aria-hidden="true">
              <i style={{ width: `${(progress.value / progress.goal) * 100}%` }} />
            </i>
            {progress.value}/{progress.goal}
          </p>
        )}
      </div>
    </li>
  )
}

/** All achievements in drawers, and on top the ones that need the least. */
export function BadgeList({ t, badges, progress }: { t: Strings; badges: Badge[]; progress: Progress[] }) {
  const near = nearest(progress, NEAR)
  const line = (badge: Badge) => (
    <Line
      key={badge}
      {...{ t, badge }}
      earned={badges.includes(badge)}
      progress={progress.find((other) => other.badge === badge)}
    />
  )
  return (
    <>
      {near.length > 0 && (
        <section className="near">
          <h2>{t.badges.near}</h2>
          <ul className="badges">{near.map(({ badge }) => line(badge))}</ul>
        </section>
      )}
      <div className="drawers">
        {BADGE_GROUPS.map(([group, goals]) => {
          const done = goals.filter(({ badge }) => badges.includes(badge)).length
          return (
            <Fold key={group} label={t.badges.groups[group]} value={`${done}/${goals.length}`}>
              <ul className="badges">{goals.map(({ badge }) => line(badge))}</ul>
            </Fold>
          )
        })}
      </div>
    </>
  )
}

const SHOWN_MS = 6_000
/** More names than this don't fit in the note. */
const NAMED = 2

/** A small note about new achievements. It goes away by itself. */
export function NewBadges({ t, badges, onSeen }: { t: Strings; badges: Badge[]; onSeen: () => void }) {
  const some = badges.length > 0
  useEffect(() => {
    if (!some) return
    const id = setTimeout(onSeen, SHOWN_MS)
    return () => clearTimeout(id)
    // The time runs from the first one, whatever happens to the callback.
  }, [some, badges.length])
  const names = badges.slice(0, NAMED).map((badge) => textOf(t, badge).name).join(', ')
  return (
    <div className="toast-place" role="status">
      {some && (
        <div className="toast">
          <Medal />
          <div>
            <b>{t.badges.fresh}</b>
            <p>
              {names} {badges.length > NAMED && t.badges.more(badges.length - NAMED)}
            </p>
          </div>
          <button type="button" className="icon-button" aria-label={t.close} onClick={onSeen}>
            <X />
          </button>
        </div>
      )}
    </div>
  )
}
