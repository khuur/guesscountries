import { useState } from 'react'
import type { Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import { formatNumber, type Strings } from '../i18n'
import { countriesIn } from '../lib/deck'
import {
  ANSWERS,
  bestKey,
  hasRounds,
  LENGTHS,
  QUIZZES,
  REGIONS,
  RULES,
  type Quiz,
  type Region,
  type Setup,
} from '../lib/setup'
import { hardest, tallyOf, totals, type Stats } from '../lib/stats'
import type { Bests } from '../lib/storage'
import { Choice } from './Choice'
import { MissedList } from './MissedList'

interface Props {
  t: Strings
  lang: Lang
  stats: Stats
  bests: Bests
  /** What the player chose last, shown first. */
  setup: Setup
  onPractise: (codes: string[], quiz: Quiz) => void
  onReset: () => void
}

const HARDEST = 6

export function Statistics({ t, lang, stats, bests, setup: chosen, onPractise, onReset }: Props) {
  const [quiz, setQuiz] = useState<Quiz>(chosen.quiz)
  const [region, setRegion] = useState<Region>(chosen.region)
  const { right, asked } = totals(stats)

  if (asked === 0 && Object.keys(bests).length === 0) {
    return (
      <section className="panel stats">
        <h1>{t.stats.title}</h1>
        <p className="intro">{t.stats.empty}</p>
      </section>
    )
  }

  const countries = countriesIn(region).toSorted((a, b) => a.name[lang].localeCompare(b.name[lang], lang))
  const known = countries.filter((c) => tallyOf(stats, quiz, c.code)?.known).length
  const difficult = hardest(stats, quiz, region, HARDEST)
  const { win, loss, draw } = stats.versus

  const records = ANSWERS.flatMap((answer) =>
    RULES.filter((rules) => rules !== 'versus').flatMap((rules) =>
      (hasRounds(rules) ? LENGTHS : LENGTHS.slice(0, 1)).map((length): Setup => ({ quiz, region, answer, rules, length })),
    ),
  )
    .map((setup) => ({ setup, score: bests[bestKey(setup)] }))
    .filter((record) => record.score !== undefined)

  return (
    <section className="panel stats">
      <h1>{t.stats.title}</h1>
      <p className="intro">{t.stats.onlyHere}</p>

      <dl className="summary">
        <div>
          <dt>{t.stats.games}</dt>
          <dd>{formatNumber(stats.games, lang)}</dd>
        </div>
        <div>
          <dt>{t.stats.accuracy}</dt>
          <dd>
            {asked ? Math.round((right / asked) * 100) : 0} %
            <small>
              {' '}
              {right}/{asked}
            </small>
          </dd>
        </div>
        <div>
          <dt>{t.longestStreak}</dt>
          <dd>{stats.bestStreak}</dd>
        </div>
        {win + loss + draw > 0 && (
          <div>
            <dt>{t.stats.versus}</dt>
            <dd>{t.stats.versusValue(win, win + loss + draw)}</dd>
          </div>
        )}
      </dl>

      <div className="stats-filter">
        <Choice
          label={t.game}
          value={quiz}
          options={QUIZZES.map((value) => ({ value, label: t.tabs[value] }))}
          onChange={setQuiz}
        />
        <Choice
          label={t.where}
          value={region}
          options={REGIONS.map((value) => ({ value, label: t.region[value] }))}
          onChange={setRegion}
        />
      </div>

      <h2>
        {t.stats.album[quiz]}{' '}
        <span>
          {known}/{countries.length}
        </span>
      </h2>
      <div className="meter" aria-hidden="true">
        <i style={{ width: `${(known / countries.length) * 100}%` }} />
      </div>
      <p className="intro">{t.stats.albumHelp}</p>
      <ul className="album">
        {countries.map(({ code, name }) => {
          const tally = tallyOf(stats, quiz, code)
          const state = !tally ? 'unseen' : tally.known ? 'known' : 'unknown'
          const label = `${name[lang]}: ${t.stats[state]}${tally ? `, ${t.stats.share(tally.right, tally.right + tally.wrong)}` : ''}`
          return (
            <li key={code} className={state}>
              <img src={flagUrl(code)} alt={label} title={label} loading="lazy" />
            </li>
          )
        })}
      </ul>

      {difficult.length > 0 && (
        <>
          <h2>{t.stats.hardest}</h2>
          <MissedList
            lang={lang}
            quiz={quiz}
            codes={difficult}
            detail={(code) => {
              const tally = tallyOf(stats, quiz, code)!
              return t.stats.share(tally.right, tally.right + tally.wrong)
            }}
          />
          <button type="button" className="secondary" onClick={() => onPractise(difficult, quiz)}>
            {t.practise}
          </button>
        </>
      )}

      <h2>{t.stats.bests}</h2>
      {records.length === 0 ? (
        <p>{t.stats.noBests}</p>
      ) : (
        <table>
          <tbody>
            {records.map(({ setup, score }) => (
              <tr key={bestKey(setup)}>
                <th scope="row">
                  {t.rules[setup.rules].name}
                  {hasRounds(setup.rules) && ` (${setup.length === 'all' ? t.all : setup.length})`}, {t.answer[setup.answer].toLowerCase()}
                </th>
                <td>{formatNumber(score!, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <button type="button" className="quiet reset" onClick={onReset}>
        {t.stats.reset}
      </button>
    </section>
  )
}
