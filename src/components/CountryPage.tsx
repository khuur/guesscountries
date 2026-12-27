import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { createContext, lazy, Suspense, useCallback, useContext, useState, type ReactNode } from 'react'
import { countryByCode, nameOf, type Lang } from '../data/countries'
import { flagUrl } from '../data/flags'
import { describeNumber, type Strings } from '../i18n'
import { neighboursOf } from '../lib/deck'
import { numberOf } from '../lib/question'
import { tallyOf, type Stats } from '../lib/stats'
import { International } from './Names'

const PinMap = lazy(() => import('./PinMap'))

const CountryContext = createContext<(code: string) => void>(() => {})
/** Opens the page of a country on top of whatever is on the screen. */
export const useCountryPage = () => useContext(CountryContext)

interface Props {
  t: Strings
  lang: Lang
  stats: Stats
  children: ReactNode
}

const TOPICS = ['flags', 'capitals', 'shapes', 'neighbours'] as const

export function CountryProvider({ t, lang, stats, children }: Props) {
  const [code, setCode] = useState<string | null>(null)
  const open = useCallback((next: string) => setCode(next), [])
  return (
    <CountryContext value={open}>
      {children}
      <Dialog.Root open={code !== null} onOpenChange={() => setCode(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content className="dialog country-page" aria-describedby={undefined}>
            {/* A new country starts at the top. */}
            {code && <Page key={code} t={t} lang={lang} stats={stats} code={code} onOpen={open} />}
            <Dialog.Close className="icon-button close" aria-label={t.close}>
              <X />
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </CountryContext>
  )
}

interface PageProps {
  t: Strings
  lang: Lang
  stats: Stats
  code: string
  onOpen: (code: string) => void
}

function Page({ t, lang, stats, code, onOpen }: PageProps) {
  const country = countryByCode(code)
  const { name, capital, continent, fact, capitalFact, neighbours } = country
  const answers = TOPICS.flatMap((topic) => {
    const tally = tallyOf(stats, topic, code)
    return tally ? [`${t.quiz[topic].name}: ${t.stats.share(tally.right, tally.right + tally.wrong)}`] : []
  })
  const inGame = neighboursOf(country)
  return (
    <div>
      <div className="country-head">
        <img src={flagUrl(code)} alt="" />
        <div>
          <Dialog.Title>
            {name[lang]} <International name={name} lang={lang} />
          </Dialog.Title>
          <p>{t.region[continent]}</p>
        </div>
      </div>
      <Suspense fallback={<p className="map-loading">{t.mapLoading}</p>}>
        <PinMap t={t} lang={lang} regions={[continent]} pin={null} wrong={[]} answer={code} missed />
      </Suspense>
      <dl className="tiles">
        <div>
          <dt>{t.country.capital}</dt>
          <dd>
            {capital[lang]} <International name={capital} lang={lang} />
          </dd>
        </div>
        <div>
          <dt>{t.country.people}</dt>
          <dd>{describeNumber(t, lang, numberOf(code, 'people'), 'people')}</dd>
        </div>
        <div>
          <dt>{t.country.land}</dt>
          <dd>{describeNumber(t, lang, numberOf(code, 'land'), 'land')}</dd>
        </div>
      </dl>
      <h3>{t.country.neighbours}</h3>
      {neighbours.length ? (
        <ul className="neighbours">
          {neighbours.map((other) => (
            <li key={other}>
              {inGame.includes(other) ? (
                <button type="button" onClick={() => onOpen(other)}>
                  <img src={flagUrl(other)} alt="" />
                  {nameOf(other, lang)}
                </button>
              ) : (
                <span>{nameOf(other, lang)}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p>{t.country.noNeighbours}</p>
      )}
      <h3>{t.country.fact}</h3>
      <p>{fact[lang]}</p>
      <p>
        <b>{capital[lang]}:</b> {capitalFact[lang]}
      </p>
      {answers.length > 0 && (
        <>
          <h3>{t.country.yours}</h3>
          {answers.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </>
      )}
    </div>
  )
}
