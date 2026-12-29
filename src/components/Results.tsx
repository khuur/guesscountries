import { CalendarDays, Check, Dumbbell, LayoutGrid, RotateCcw, Share2, Trophy } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { Lang } from '../data/countries'
import { dateText, formatNumber, type Strings } from '../i18n'
import { celebrate } from '../lib/celebrate'
import { feel, play } from '../lib/sound'
import { isLate, squares, type Daily } from '../lib/daily'
import type { Game } from '../lib/game'
import { questionOf } from '../lib/question'
import { Duel, SendChallenge } from './Challenge'
import { Counter } from './Counter'
import { MissedList } from './MissedList'
import { DaySquares } from './Archive'
import { Postmark } from './Pixel'

interface Props {
  t: Strings
  lang: Lang
  game: Game
  /** For the days in a row. */
  daily: Daily | null
  onAgain: () => void
  /** Left out where the questions can't be repeated one by one. */
  onPractise?: (codes: string[]) => void
  onHome: () => void
  onArchive: () => void
}

export function Results({ t, lang, game, daily, onAgain, onPractise, onHome, onArchive }: Props) {
  const correct = game.results.filter((r) => r.correct).length
  const questions = useMemo(() => game.results.map((_, i) => questionOf(game.setup, game.deck, i)), [game])
  const missed = questions.filter((_, i) => !game.results[i]!.correct)
  const share = correct / game.results.length
  // In a learning round everything is right in the end.
  const learned = game.learning && game.results.at(-1)!.correct
  const title = learned ? t.learn.done : share >= 0.8 ? t.over.good : share >= 0.5 ? t.over.ok : t.over.low
  const isRecord = game.bestKey !== null && game.score > game.bestBefore

  const beat = game.rival !== null && game.score > game.rival.score
  const special = isRecord || learned || beat || share >= 0.8
  useEffect(() => {
    if (!special) return
    void celebrate()
    play('win')
    feel('win')
  }, [special])

  // Counts up from zero.
  const [score, setScore] = useState(0)
  useEffect(() => setScore(game.score), [game.score])

  return (
    <section className="panel narrow results">
      <h1>{title}</h1>
      <p className="final">
        <Counter value={score} lang={lang} />
        <span>{t.score}</span>
        {isRecord && (
          <mark>
            <Trophy />
            {t.newBest}
          </mark>
        )}
      </p>
      <Duel t={t} lang={lang} game={game} />
      {game.learning && (
        <p className="intro center">
          {learned ? t.learn.result(new Set(game.results.map(({ code }) => code)).size) : t.learn.capped}
        </p>
      )}
      <dl className="tiles">
        <div>
          <dt>{t.correctCount}</dt>
          <dd>
            {correct}
            <small>/{game.results.length}</small>
          </dd>
        </div>
        <div>
          <dt>{t.longestStreak}</dt>
          <dd>{game.bestStreak}</dd>
        </div>
        {game.timeBonus > 0 && (
          <div>
            <dt>{t.timeBonus}</dt>
            <dd>{t.points(game.timeBonus)}</dd>
          </div>
        )}
        {game.bestKey && !isRecord && (
          <div>
            <dt>{t.best}</dt>
            <dd>{formatNumber(game.bestBefore, lang)}</dd>
          </div>
        )}
      </dl>
      {game.daily && <DailyResult t={t} lang={lang} game={game} date={game.daily} run={isLate(game.id) ? null : (daily?.run ?? 1)} />}

      <div className="actions">
        {!game.daily && (
          <button type="button" className="primary large" autoFocus onClick={onAgain}>
            <RotateCcw />
            {game.learning ? t.learn.again : t.again}
          </button>
        )}
        {game.daily && (
          <button type="button" className="secondary large" onClick={onArchive}>
            <CalendarDays />
            {t.daily.archive}
          </button>
        )}
        {missed.length > 0 && !game.learning && onPractise && (
          <button
            type="button"
            className="secondary large"
            onClick={() => onPractise([...new Set(missed.map(({ country }) => country.code))])}
          >
            <Dumbbell />
            {t.practise}
          </button>
        )}
        <button type="button" className="secondary large" onClick={onHome}>
          <LayoutGrid />
          {t.home}
        </button>
      </div>
      <SendChallenge t={t} lang={lang} game={game} />

      {missed.length > 0 && (
        <>
          <h2>{t.missedTitle}</h2>
          <MissedList t={t} lang={lang} questions={missed} />
        </>
      )}
    </section>
  )
}

interface DailyProps {
  t: Strings
  lang: Lang
  game: Game
  date: string
  /** Null for one that was played later. */
  run: number | null
}

/** The squares to send to friends. They say how it went, but not what the flags were. */
function DailyResult({ t, lang, game, date, run }: DailyProps) {
  const [copied, setCopied] = useState(false)
  const row = squares(game.results)
  const right = game.results.filter(({ correct }) => correct).length
  const day = dateText(date, lang, { dateStyle: 'long' })
  const text = `${t.daily.message(day, right, game.deck.length, formatNumber(game.score, lang))}\n${row}\n${location.origin}`

  async function share() {
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text })
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      // Cancelled or not allowed. The text can be selected by hand.
    }
  }

  return (
    <div className="daily-card">
      <Postmark label={t.daily.stamp} date={dateText(date, lang, { day: 'numeric', month: 'numeric' })} />
      <h2>
        <CalendarDays /> {t.daily.title}
      </h2>
      <p className="daily-day">{day}</p>
      <p className="daily-score">
        <b>
          {right}
          <small>/{game.deck.length}</small>
        </b>
        <span>{formatNumber(game.score, lang)} {t.score.toLowerCase()}</span>
      </p>
      <DaySquares results={game.results} length={game.deck.length} />
      <p className="help">{t.daily.legend}</p>
      <p>
        {run === null ? (
          t.daily.late
        ) : (
          <>
            <b>{t.daily.run(run)}.</b> {t.daily.tomorrow}
          </>
        )}
      </p>
      <button type="button" className="primary" onClick={share}>
        {copied ? <Check /> : <Share2 />}
        {copied ? t.daily.copied : t.daily.share}
      </button>
    </div>
  )
}
