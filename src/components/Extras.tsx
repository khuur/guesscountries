import { CalendarDays, Dumbbell, GalleryHorizontalEnd } from 'lucide-react'
import type { Strings } from '../i18n'
import { squares, type Daily } from '../lib/daily'

interface Props {
  t: Strings
  /** Today's challenge, if it was started. */
  daily: Daily | null
  /** How many countries are waiting to be repeated today. */
  due: number
  /** Left out where nothing can be learned one by one, as in mixed games. */
  onLearn?: () => void
  onDaily: () => void
  onStudy: () => void
}

/** Ways to play that need no settings of their own. */
export function Extras({ t, daily, due, onLearn, onDaily, onStudy }: Props) {
  const results = daily?.game.results ?? []
  const over = daily?.game.phase === 'over'
  const right = results.filter(({ correct }) => correct).length
  return (
    <div className="extras">
      <button type="button" className={over ? 'done' : 'special'} onClick={onDaily}>
        <CalendarDays />
        <b>{t.daily.title}</b>
        <span>{over ? t.daily.done(right, results.length) : daily ? t.daily.resume : t.daily.text}</span>
        {results.length > 0 && <small aria-hidden="true">{squares(results)}</small>}
      </button>
      {onLearn && (
        <button type="button" onClick={onLearn}>
          <Dumbbell />
          <b>{t.learn.title}</b>
          <span>{due ? t.learn.due(due) : t.learn.text}</span>
        </button>
      )}
      <button type="button" onClick={onStudy}>
        <GalleryHorizontalEnd />
        <b>{t.study.title}</b>
        <span>{t.study.text}</span>
      </button>
    </div>
  )
}
