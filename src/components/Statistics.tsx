import { Dumbbell, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { fullName, type Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import { describeRegions, formatNumber, type Strings } from '../i18n'
import { poolOf } from '../lib/deck'
import { BADGES as ALL_BADGES, type Badge } from '../lib/badges'
import { questionOf } from '../lib/question'
import { topicOf } from '../lib/learn'
import { canPin, CONTINENTS, hasRounds, REGIONS, setupOf, type Region, type Setup } from '../lib/setup'
import { hardest, tallyOf, totals, type Stats } from '../lib/stats'
import type { Bests } from '../lib/storage'
import { BadgeList } from './Badges'
import { Choice } from './Choice'
import { useCountryPage } from './CountryPage'
import { MissedList } from './MissedList'

interface Props {
  t: Strings
  lang: Lang
  stats: Stats
  bests: Bests
  badges: Badge[]
  /** What the player chose last, shown first. */
  setup: Setup
  onPractise: (codes: string[], quiz: Album) => void
  onReset: () => void
}

const HARDEST = 6
/** What has its own album. */
type Album = 'flags' | 'capitals' | 'shapes' | 'neighbours'
const ALBUMS: Album[] = ['flags', 'capitals', 'shapes', 'neighbours']

export function Statistics({ t, lang, stats, bests, badges, setup: chosen, onPractise, onReset }: Props) {
  const [quiz, setQuiz] = useState<Album>(ALBUMS.find((album) => album === topicOf(chosen)) ?? 'flags')
  const [where, setWhere] = useState<'world' | Region>(chosen.regions.length === 1 ? chosen.regions[0]! : 'world')
  const openCountry = useCountryPage()
  const places: ('world' | Region)[] = ['world', ...(quiz === 'flags' || quiz === 'capitals' ? REGIONS : CONTINENTS)]
  const regions = where === 'world' || !places.includes(where) ? CONTINENTS : [where]
  const { right, asked } = totals(stats)

  if (asked === 0 && Object.keys(bests).length === 0) {
    return (
      <section className="panel narrow stats">
        <h1>{t.stats.title}</h1>
        <p className="intro">{t.stats.empty}</p>
      </section>
    )
  }

  const countries = poolOf({ quiz, regions }).toSorted((a, b) => a.name[lang].localeCompare(b.name[lang], lang))
  const known = countries.filter((c) => tallyOf(stats, quiz, c.code)?.known).length
  const difficult = hardest(stats, quiz, regions, HARDEST)
  const { win, loss, draw } = stats.versus

  // Under one continent also the scores of games that combined it with others.
  const records = Object.entries(bests)
    .map(([key, score]) => ({ key, score, setup: setupOf(key) }))
    .filter(
      (record): record is { key: string; score: number; setup: Setup } =>
        record.setup !== null &&
        topicOf(record.setup) === quiz &&
        record.setup.regions.some((region) => regions.includes(region)),
    )
    .sort((a, b) => a.setup.regions.length - b.setup.regions.length || a.key.localeCompare(b.key))

  return (
    <section className="panel narrow stats">
      <h1>{t.stats.title}</h1>
      <p className="intro">{t.stats.onlyHere}</p>

      <dl className="tiles">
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
          wrap
          options={ALBUMS.map((value) => ({ value, label: t.quiz[value].name }))}
          onChange={setQuiz}
        />
        <Choice
          label={t.where}
          wrap
          value={places.includes(where) ? where : 'world'}
          options={places.map((value) => ({ value, label: value === 'world' ? t.world : t.region[value] }))}
          onChange={setWhere}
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
      <p className="intro">
        {t.stats.albumHelp} {t.stats.tap}
      </p>
      <ul className="album">
        {countries.map(({ code, name }) => {
          const tally = tallyOf(stats, quiz, code)
          const state = !tally ? 'unseen' : tally.known ? 'known' : 'unknown'
          const label = `${fullName(name, lang)}: ${t.stats[state]}${tally ? `, ${t.stats.share(tally.right, tally.right + tally.wrong)}` : ''}`
          return (
            <li key={code} className={state}>
              <button type="button" className="plain" title={label} onClick={() => openCountry(code)}>
                <img src={flagUrl(code)} alt={label} loading="lazy" />
              </button>
            </li>
          )
        })}
      </ul>

      {difficult.length > 0 && (
        <>
          <h2>{t.stats.hardest}</h2>
          <MissedList
            t={t}
            lang={lang}
            questions={difficult.map((_, i) => questionOf({ ...chosen, quiz, regions, answer: 'type' }, difficult, i))}
            detail={({ country }) => {
              const tally = tallyOf(stats, quiz, country.code)!
              return t.stats.share(tally.right, tally.right + tally.wrong)
            }}
          />
          <button type="button" className="secondary" onClick={() => onPractise(difficult, quiz)}>
            <Dumbbell />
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
            {records.map(({ key, setup, score }) => (
              <tr key={key}>
                <th scope="row">
                  <b>{describeRegions(t, setup.regions)}</b>
                  <br />
                  {setup.quiz !== quiz && `${t.quiz[setup.quiz].name}, `}
                  {t.rules[setup.rules].name}
                  {hasRounds(setup.rules) && ` (${setup.length === 'all' ? t.all : setup.length})`}
                  {canPin(setup.quiz) && `, ${t.answer[setup.answer].toLowerCase()}`}
                </th>
                <td>{formatNumber(score, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>
        {t.badges.title} <span>{t.badges.earned(badges.length, ALL_BADGES.length)}</span>
      </h2>
      <BadgeList t={t} badges={badges} />

      <button type="button" className="ghost reset" onClick={onReset}>
        <Trash2 />
        {t.stats.reset}
      </button>
    </section>
  )
}
