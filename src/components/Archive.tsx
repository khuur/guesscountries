import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import type { Lang } from '../data/countries'
import { dateText, type Strings } from '../i18n'
import { archiveDays, DAILY_LENGTH, type Archive as Games } from '../lib/daily'
import type { Result } from '../lib/game'

const POLE = 'M0 0h2v24H0z'
const CLOTH = 'M2 1h18v13H2z'
const RIGHT = 'M8 7.6l2.4 2.4 4.6-5'
const WRONG = 'M9 4.5l5 6M14 4.5l-5 6'

/** A little flag on a pole for each question of the day, in the colour of the result. */
export function DaySquares({ results, length, started }: { results: Result[]; length: number; started?: boolean }) {
  return (
    <span className={started ? 'day-squares started' : 'day-squares'} aria-hidden="true">
      {Array.from({ length }, (_, i) => {
        const result = results[i]
        const state = !result ? undefined : !result.correct ? 'miss' : result.tries === 1 && !result.hints.length ? 'hit' : 'almost'
        return (
          <svg key={i} className={state} viewBox="0 0 20 24">
            <path className="pole" d={POLE} />
            <path className="cloth" d={CLOTH} />
            {result && <path className="mark" d={result.correct ? RIGHT : WRONG} />}
          </svg>
        )
      })}
    </span>
  )
}

interface Props {
  t: Strings
  lang: Lang
  today: string
  games: Games
  onPlay: (day: string) => void
  onBack: () => void
}

/** Today and this many before it. The others only when they are asked for. */
const FIRST = 8

/** The daily challenges of the last weeks. */
export function Archive({ t, lang, today, games, onPlay, onBack }: Props) {
  const days = archiveDays(today)
  const [all, setAll] = useState(false)
  return (
    <section className="panel narrow archive">
      <button type="button" className="back" onClick={onBack}>
        <ArrowLeft />
        {t.study.back}
      </button>
      <h1>{t.daily.archiveTitle}</h1>
      <p className="intro">{t.daily.archiveText}</p>
      <ol className="days">
        {days.slice(0, all ? undefined : FIRST).map((day) => {
          const game = games[day]
          const over = game?.phase === 'over'
          const right = game?.results.filter(({ correct }) => correct).length ?? 0
          const action = over ? t.daily.see : game ? t.daily.goOn : t.daily.play
          const date = dateText(day, lang, { weekday: 'long', day: 'numeric', month: 'long' })
          return (
            <li key={day} className={day === today ? 'is-today' : undefined}>
              <button type="button" aria-label={`${date}: ${action}`} onClick={() => onPlay(day)}>
                <span className="day-date">
                  <b>{dateText(day, lang, { day: 'numeric' })}</b>
                  {dateText(day, lang, { month: 'short' })}
                </span>
                <span className="day-what">
                  <b>{day === today ? t.daily.today : dateText(day, lang, { weekday: 'long' })}</b>
                  {game ? <DaySquares results={game.results} length={DAILY_LENGTH} /> : day === days.at(-1) && t.daily.lastDay}
                </span>
                {over && (
                  <span className="day-score">
                    {right}
                    <small>/{DAILY_LENGTH}</small>
                  </span>
                )}
                <span className={over ? 'day-action' : 'day-action play'}>{action}</span>
              </button>
            </li>
          )
        })}
      </ol>
      {!all && (
        <button type="button" className="secondary" onClick={() => setAll(true)}>
          {t.daily.older}
        </button>
      )}
    </section>
  )
}
