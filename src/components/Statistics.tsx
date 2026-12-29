import { Dumbbell, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { Lang } from '../data/countries'
import { describeRegions, formatNumber, type Strings } from '../i18n'
import { poolOf } from '../lib/deck'
import { BADGES as ALL_BADGES, type Badge, type Progress } from '../lib/badges'
import { questionOf } from '../lib/question'
import { topicOf } from '../lib/learn'
import { canPin, CONTINENTS, hasRounds, REGIONS, setupOf, type Region, type Setup } from '../lib/setup'
import { hardest, tallyOf, totals, type Stats } from '../lib/stats'
import type { Bests } from '../lib/storage'
import { Album } from './Album'
import { BadgeList } from './Badges'
import { Choice } from './Choice'
import { MissedList } from './MissedList'

interface Props {
  t: Strings
  lang: Lang
  stats: Stats
  bests: Bests
  badges: Badge[]
  progress: Progress[]
  /** What the player chose last, shown first. */
  setup: Setup
  onPractise: (codes: string[], quiz: AlbumTopic) => void
  onReset: () => void
  /** Learning and flash cards, at the top. */
  practice: ReactNode
}

const HARDEST = 6
/** What has its own album. */
type AlbumTopic = 'flags' | 'capitals' | 'shapes' | 'neighbours'
type Part = 'overview' | 'album' | 'badges'
const PARTS: Part[] = ['overview', 'album', 'badges']
const ALBUMS: AlbumTopic[] = ['flags', 'capitals', 'shapes', 'neighbours']

export function Statistics({ t, lang, stats, bests, badges, progress, setup: chosen, onPractise, onReset, practice }: Props) {
  const [part, setPart] = useState<Part>('overview')
  const [quiz, setQuiz] = useState<AlbumTopic>(ALBUMS.find((album) => album === topicOf(chosen)) ?? 'flags')
  const [where, setWhere] = useState<'world' | Region>(chosen.regions.length === 1 ? chosen.regions[0]! : 'world')
  const places: ('world' | Region)[] = ['world', ...(quiz === 'flags' || quiz === 'capitals' ? REGIONS : CONTINENTS)]
  const regions: Region[] = where === 'world' || !places.includes(where) ? CONTINENTS : [where]
  const { right, asked } = totals(stats)

  const empty = asked === 0 && Object.keys(bests).length === 0

  const countries = poolOf({ quiz, regions }).toSorted((a, b) => a.name[lang].localeCompare(b.name[lang], lang))
  const difficult = hardest(stats, quiz, countries, HARDEST)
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

  const filter = (
    <div className="stats-filter">
      <Choice
        label={t.game}
        value={quiz}
        wrap
        folded
        options={ALBUMS.map((value) => ({ value, label: t.quiz[value].name }))}
        onChange={setQuiz}
      />
      <Choice
        label={t.where}
        wrap
        folded
        value={places.includes(where) ? where : 'world'}
        options={places.map((value) => ({ value, label: value === 'world' ? t.world : t.region[value] }))}
        onChange={setWhere}
      />
    </div>
  )

  const overview = () => (
    <>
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

      {filter}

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

      <p className="only-here">{t.stats.onlyHere}</p>
      <button type="button" className="ghost reset" onClick={onReset}>
        <Trash2 />
        {t.stats.reset}
      </button>
    </>
  )

  return (
    <section className="panel narrow stats">
      <h1>{t.tabs.me}</h1>
      {practice}
      <div className="parts" role="tablist">
        {PARTS.map((value) => (
          <button key={value} type="button" role="tab" aria-selected={part === value} onClick={() => setPart(value)}>
            {t.stats.parts[value]}
            {value === 'badges' && (
              <small>
                {badges.length}/{ALL_BADGES.length}
              </small>
            )}
          </button>
        ))}
      </div>
      {part === 'overview' && (empty ? <p className="intro">{t.stats.empty}</p> : overview())}
      {part === 'album' && (
        <>
          {filter}
          <Album
            key={`${quiz} ${where}`}
            {...{ t, lang, stats, countries }}
            topic={quiz}
            title={t.stats.album[quiz]}
          />
        </>
      )}
      {part === 'badges' && <BadgeList t={t} badges={badges} progress={progress} />}
    </section>
  )
}
