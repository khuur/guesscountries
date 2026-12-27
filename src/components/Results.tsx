import NumberFlow from '@number-flow/react'
import { Dumbbell, LayoutGrid, RotateCcw, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Lang } from '../data/countries'
import { formatNumber, type Strings } from '../i18n'
import { celebrate } from '../lib/celebrate'
import type { Game } from '../lib/game'
import { MissedList } from './MissedList'

interface Props {
  t: Strings
  lang: Lang
  game: Game
  onAgain: () => void
  onPractise: (codes: string[]) => void
  onHome: () => void
}

export function Results({ t, lang, game, onAgain, onPractise, onHome }: Props) {
  const correct = game.results.filter((r) => r.correct).length
  const missed = game.results.filter((r) => !r.correct).map((r) => r.code)
  const share = correct / game.results.length
  const title = share >= 0.8 ? t.over.good : share >= 0.5 ? t.over.ok : t.over.low
  const isRecord = game.bestKey !== null && game.score > game.bestBefore


  const special = isRecord || share >= 0.8
  useEffect(() => {
    if (special) void celebrate()
  }, [special])

  // Counts up from zero.
  const [score, setScore] = useState(0)
  useEffect(() => setScore(game.score), [game.score])

  return (
    <section className="panel narrow results">
      <h1>{title}</h1>
      <p className="final">
        <NumberFlow value={score} locales={lang} />
        <span>{t.score}</span>
        {isRecord && (
          <mark>
            <Trophy />
            {t.newBest}
          </mark>
        )}
      </p>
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

      <div className="actions">
        <button type="button" className="primary large" autoFocus onClick={onAgain}>
          <RotateCcw />
          {t.again}
        </button>
        {missed.length > 0 && (
          <button type="button" className="secondary large" onClick={() => onPractise(missed)}>
            <Dumbbell />
            {t.practise}
          </button>
        )}
        <button type="button" className="secondary large" onClick={onHome}>
          <LayoutGrid />
          {t.home}
        </button>
      </div>

      {missed.length > 0 && (
        <>
          <h2>{t.missedTitle}</h2>
          <MissedList lang={lang} quiz={game.setup.quiz} codes={missed} />
        </>
      )}
    </section>
  )
}
