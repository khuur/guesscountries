import { countryByCode, type Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import { formatNumber, type Strings } from '../i18n'
import type { Game } from '../lib/game'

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
  const missed = game.results.filter((r) => !r.correct).map((r) => countryByCode(r.code))
  const share = correct / game.results.length
  const title = share >= 0.8 ? t.over.good : share >= 0.5 ? t.over.ok : t.over.low
  const isRecord = game.bestKey !== null && game.score > game.bestBefore

  return (
    <section className="panel results">
      <h1>{title}</h1>
      <p className="final">
        <b>{formatNumber(game.score, lang)}</b> <span>{t.score}</span>
        {isRecord && <mark>{t.newBest}</mark>}
      </p>
      <dl className="summary">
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
        <button type="button" className="primary" autoFocus onClick={onAgain}>
          {t.again}
        </button>
        {missed.length > 0 && (
          <button type="button" className="secondary" onClick={() => onPractise(missed.map((c) => c.code))}>
            {t.practise}
          </button>
        )}
        <button type="button" className="quiet" onClick={onHome}>
          {t.home}
        </button>
      </div>

      {missed.length > 0 && (
        <>
          <h2>{t.missedTitle}</h2>
          <ul className="missed">
            {missed.map((country) => (
              <li key={country.code}>
                <img src={flagUrl(country.code)} alt="" />
                <div>
                  <h3>{country.name[lang]}</h3>
                  <p>{country.fact[lang]}</p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
