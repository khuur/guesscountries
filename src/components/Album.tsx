import { BookOpen, Check, ChevronDown, CircleDashed, Info, Pointer, X, type LucideIcon } from 'lucide-react'
import { Fragment, useId, useState } from 'react'
import type { Country, Lang } from '../data/countries'
import type { Strings } from '../i18n'
import type { Topic } from '../lib/question'
import { tallyOf, type Stats } from '../lib/stats'
import { useCountryPage } from './CountryPage'
import { Flag } from './Flag'
import { International } from './Names'

interface Props {
  t: Strings
  lang: Lang
  stats: Stats
  topic: Topic
  title: string
  countries: Country[]
}

type State = 'known' | 'unknown' | 'unseen'
const ICONS: Record<State, LucideIcon> = { known: Check, unknown: X, unseen: CircleDashed }

/** Every country with its name. A tap opens a few lines about it right below its row. */
export function Album({ t, lang, stats, topic, title, countries }: Props) {
  const [open, setOpen] = useState<string | null>(null)
  const [explained, setExplained] = useState(false)
  const openCountry = useCountryPage()
  const id = useId()
  const known = countries.filter(({ code }) => tallyOf(stats, topic, code)?.known).length
  return (
    <>
      <div className="album-head">
        <h2>
          {title}{' '}
          <span>
            {known}/{countries.length}
          </span>
        </h2>
        <button
          type="button"
          className="icon-button"
          aria-label={t.stats.legend}
          title={t.stats.legend}
          aria-expanded={explained}
          aria-controls={`${id}legend`}
          onClick={() => setExplained(!explained)}
        >
          <Info />
        </button>
      </div>
      <div className="meter" aria-hidden="true">
        <i style={{ width: `${(known / countries.length) * 100}%` }} />
      </div>
      <p className="intro" id={`${id}legend`} hidden={!explained}>
        {t.stats.albumHelp}
      </p>
      <p className="album-tap">
        <Pointer /> {t.stats.tap}
      </p>
      <ul className="album">
        {countries.map(({ code, name, capital }) => {
          const tally = tallyOf(stats, topic, code)
          const state: State = !tally ? 'unseen' : tally.known ? 'known' : 'unknown'
          const Icon = ICONS[state]
          return (
            <Fragment key={code}>
              <li className={state}>
                <button
                  type="button"
                  className="plain"
                  aria-label={`${name[lang]}: ${t.stats[state]}`}
                  aria-expanded={open === code}
                  onClick={() => setOpen(open === code ? null : code)}
                >
                  <Flag code={code} lazy />
                  <b>{name[lang]}</b>
                  <span className="album-state">
                    {tally && <Icon />}
                    <ChevronDown />
                  </span>
                </button>
              </li>
              {/* The next flags fill up the row, so this comes right below it. */}
              {open === code && (
                <li className="album-more">
                  <h3>
                    {name[lang]} <International name={name} lang={lang} />
                  </h3>
                  <p className={state}>
                    <Icon /> {t.stats[state]}
                    {tally && `, ${t.stats.share(tally.right, tally.right + tally.wrong)}`}
                  </p>
                  <p>
                    {t.country.capital}: <b>{capital[lang]}</b>
                  </p>
                  <button type="button" className="secondary" onClick={() => openCountry(code)}>
                    <BookOpen /> {t.stats.wholePage}
                  </button>
                </li>
              )}
            </Fragment>
          )
        })}
      </ul>
    </>
  )
}
