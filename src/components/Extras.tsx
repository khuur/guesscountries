import { ArrowRight, CalendarDays } from 'lucide-react'
import type { Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import { dateText, type Strings } from '../i18n'
import type { Daily } from '../lib/daily'
import { DaySquares } from './Archive'
import { Postmark } from './Pixel'

interface DailyProps {
  t: Strings
  lang: Lang
  today: string
  /** Today's challenge, if it was started. */
  daily: Daily | null
  onDaily: () => void
  onArchive: () => void
}

/** The daily challenge as a ticket: the game on the left, the date on the stub. */
export function DailyTicket({ t, lang, today, daily, onDaily, onArchive }: DailyProps) {
  const results = daily?.game.results ?? []
  const over = daily?.game.phase === 'over'
  const [day, month] = [
    dateText(today, lang, { day: 'numeric' }).replace('.', ''),
    dateText(today, lang, { month: 'short' }).replace('.', ''),
  ]
  const right = results.filter(({ correct }) => correct).length
  return (
    <div className="today-place">
      <section className="today">
        <button type="button" className="today-play" onClick={onDaily}>
          <b>{t.daily.title}</b>
          <span className="today-text">
            {over ? t.daily.done(right, results.length) : daily ? t.daily.resume : t.daily.text}
            <ArrowRight />
          </span>
          <DaySquares results={results} length={10} started={!!daily} />
        </button>
        {over && <Postmark label={t.daily.stamp} date={dateText(today, lang, { day: 'numeric', month: 'numeric' })} />}
        <p className="today-date" aria-hidden="true">
          <b>{day}</b>
          <b>{month}</b>
        </p>
      </section>
      <button type="button" className="text-link today-archive" onClick={onArchive}>
        {t.daily.previous}
        <ArrowRight />
      </button>
    </div>
  )
}

interface PracticeProps {
  t: Strings
  /** How many countries are waiting to be repeated today. */
  due: number
  /** Left out where nothing can be learned one by one, as in mixed games. */
  onLearn?: () => void
  onStudy: () => void
  onArchive: () => void
}

/** Ways to practise without points: what the player doesn't know yet, flash cards, and the daily challenges of the last weeks. */
export function Practice({ t, due, onLearn, onStudy, onArchive }: PracticeProps) {
  return (
    <div className="practice">
      {onLearn && (
        <button type="button" className="px chosen" onClick={onLearn}>
          <TwoFlags codes={['dk', 'it']} />
          <b>{t.learn.title}</b>
          <span>{due ? t.learn.due(due) : t.learn.text}</span>
        </button>
      )}
      <button type="button" className="px" onClick={onStudy}>
        <TwoFlags codes={['jp', 'hu']} />
        <b>{t.study.title}</b>
        <span>{t.study.text}</span>
      </button>
      <button type="button" className="px" onClick={onArchive}>
        <CalendarDays className="practice-icon" />
        <b>{t.daily.archiveTitle}</b>
        <span>{t.daily.archiveShort}</span>
      </button>
    </div>
  )
}

function TwoFlags({ codes }: { codes: string[] }) {
  return (
    <span className="two-flags" aria-hidden="true">
      {codes.map((code) => (
        <img key={code} src={flagUrl(code)} alt="" draggable={false} />
      ))}
    </span>
  )
}
