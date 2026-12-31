import { CalendarDays, Check, Dumbbell, LayoutGrid, Share2, Trophy } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import type { Lang } from '../data/countries'
import { dateText, formatNumber, type Strings } from '../i18n'
import { celebrate } from '../lib/celebrate'
import { feel, play } from '../lib/sound'
import { dailyBoard, type BoardReply } from '../lib/api'
import { isLate, squares, type Daily } from '../lib/daily'
import { MAX_NAME } from '../lib/lobby'
import { loadBoardDay, loadName, playerId, saveBoardDay, saveName } from '../lib/storage'
import type { Game } from '../lib/game'
import { questionOf } from '../lib/question'
import { Duel, SendChallenge } from './Challenge'
import { Counter } from './Counter'
import { MissedList } from './MissedList'
import { DaySquares } from './Archive'
import { Globe, Hills, Postmark, TicketButton } from './Pixel'
import { WavingFlag } from './WavingFlag'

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
  /** The flag planted at the end of the trip: the last country the player knew, or else the last one. */
  const planted = game.results.findLast((r) => r.correct)?.code ?? game.results.at(-1)?.code
  const hints = game.results.reduce((sum, r) => sum + (r.hints?.length ?? 0), 0)

  return (
    <section className="panel narrow results">
      <div className="finish-sky">
        <Globe />
        <h1>{title}</h1>
        <p className="final">
          <Counter value={score} lang={lang} />
          <span>{t.trip.pointsWord(game.score)}</span>
          {isRecord && (
            <mark>
              <Trophy />
              {t.newBest}
            </mark>
          )}
        </p>
        {planted && (
          <div className="finish-flag" aria-hidden="true">
            <i className="pole" />
            <WavingFlag code={planted} moving />
          </div>
        )}
        <Hills className="finish-hills" />
      </div>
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
        {game.setup.hints !== false && (
          <div>
            <dt>{t.hints}</dt>
            <dd>{hints}</dd>
          </div>
        )}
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
      {game.daily && !isLate(game.id) && <DailyBoard t={t} lang={lang} game={game} day={game.daily} />}

      <div className="actions">
        {!game.daily && (
          <TicketButton className="again" autoFocus onClick={onAgain}>
            {game.learning ? t.learn.again : t.again}
          </TicketButton>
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
        <span>{formatNumber(game.score, lang)} {t.trip.pointsWord(game.score)}</span>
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

/** Everybody who played today's flags and wrote a name, the best first. */
function DailyBoard({ t, lang, game, day }: { t: Strings; lang: Lang; game: Game; day: string }) {
  const [board, setBoard] = useState<BoardReply | null | 'loading'>('loading')
  const [name, setName] = useState(loadName)
  const [written, setWritten] = useState(() => loadBoardDay() === day)
  const [busy, setBusy] = useState(false)
  const id = useMemo(playerId, [])

  useEffect(() => {
    let current = true
    void dailyBoard({ action: 'list', day, id }).then((reply) => current && setBoard(reply))
    return () => {
      current = false
    }
  }, [day, id])

  async function submit(event: FormEvent) {
    event.preventDefault()
    const clean = name.trim()
    if (!clean) return
    setBusy(true)
    saveName(clean)
    const right = game.results.filter(({ correct }) => correct).length
    const reply = await dailyBoard({ action: 'submit', day, id, name: clean, score: game.score, right })
    setBusy(false)
    if (!reply) return setBoard(null)
    setBoard(reply)
    saveBoardDay(day)
    setWritten(true)
  }

  const rows = board && board !== 'loading' ? board.rows : []
  return (
    <section className="daily-board" aria-labelledby="board-title">
      <h2 id="board-title">
        <Trophy /> {t.daily.board}
      </h2>
      {!written && (
        <form className="board-join" onSubmit={submit}>
          <p>{t.daily.boardText}</p>
          <div>
            <input
              type="text"
              value={name}
              maxLength={MAX_NAME}
              autoComplete="nickname"
              placeholder={t.daily.boardName}
              aria-label={t.daily.boardName}
              onChange={(event) => setName(event.target.value)}
            />
            <button type="submit" className="px chosen" disabled={busy || !name.trim()}>
              {t.daily.boardSend}
            </button>
          </div>
        </form>
      )}
      {board === null && <p className="notice">{t.daily.boardOffline}</p>}
      {board !== null && board !== 'loading' && rows.length === 0 && <p className="empty-line">{t.daily.boardEmpty}</p>}
      {rows.length > 0 && (
        <ol className="board-rows">
          {rows.map((row, i) => (
            <li key={i} className={row.you ? 'you' : undefined}>
              <span className="board-place">{i + 1}</span>
              <b>{row.name}</b>
              <span className="board-right">
                {row.right}/{game.deck.length}
              </span>
              <span className="board-score">{formatNumber(row.score, lang)}</span>
            </li>
          ))}
        </ol>
      )}
      {board && board !== 'loading' && board.rank !== null && board.rank > rows.length && (
        <p className="board-me">{t.daily.boardRank(board.rank, board.total)}</p>
      )}
    </section>
  )
}
