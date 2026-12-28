import { ArrowRight, CalendarDays } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Lang } from '../data/countries'
import { dateText, type Strings } from '../i18n'
import type { Daily } from '../lib/daily'
import { DaySquares } from './Archive'
import { WavingFlag } from './WavingFlag'

interface Props {
  t: Strings
  lang: Lang
  today: string
  /** Today's challenge, if it was started. */
  daily: Daily | null
  /** How many countries are waiting to be repeated today. */
  due: number
  /** Left out where nothing can be learned one by one, as in mixed games. */
  onLearn?: () => void
  onDaily: () => void
  onArchive: () => void
  onStudy: () => void
  /** Which version is open, in the corner. */
  children: ReactNode
}

/** Ways to play that need no settings of their own. */
export function Extras({ t, lang, today, daily, due, onLearn, onDaily, onArchive, onStudy, children }: Props) {
  const results = daily?.game.results ?? []
  const over = daily?.game.phase === 'over'
  const started = !!daily && !over
  const right = results.filter(({ correct }) => correct).length
  return (
    <div className="foot">
      <section className="today">
        <button type="button" className="today-play" onClick={onDaily}>
          <span className="today-date">{dateText(today, lang, { day: 'numeric', month: 'long' })}</span>
          <b>
            {t.daily.title}
            {!started && <ArrowRight />}
          </b>
          <span className={daily ? 'today-text started' : 'today-text'}>
            {over ? t.daily.done(right, results.length) : daily ? t.daily.resume : t.daily.text}
            {started && <ArrowRight />}
          </span>
          <DaySquares results={results} length={10} started={!!daily} />
        </button>
        <button type="button" className="today-archive" onClick={onArchive}>
          <CalendarDays />
          {t.daily.archive}
        </button>
      </section>
      <div className="extras">
        {onLearn && (
          <button type="button" className="weak" onClick={onLearn}>
            <TwoFlags codes={['dk', 'ie']} />
            <b>{t.learn.title}</b>
            <span>{due ? t.learn.due(due) : t.learn.text}</span>
            <ArrowRight />
          </button>
        )}
        <button type="button" onClick={onStudy}>
          <TwoFlags codes={['ua', 'fr']} />
          <b>{t.study.title}</b>
          <span>{t.study.text}</span>
          <ArrowRight />
        </button>
        {children}
      </div>
    </div>
  )
}

function TwoFlags({ codes }: { codes: string[] }) {
  return (
    <span className="two-flags" aria-hidden="true">
      {codes.map((code) => (
        <WavingFlag key={code} code={code} />
      ))}
    </span>
  )
}
