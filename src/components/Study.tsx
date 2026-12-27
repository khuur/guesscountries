import { ChevronLeft, ChevronRight, Eye, Shuffle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { Lang } from '../data/countries'
import type { Strings } from '../i18n'
import { countriesIn, shuffle } from '../lib/deck'
import { REGIONS, type Region } from '../lib/setup'
import { Choice } from './Choice'
import { useCountryPage } from './CountryPage'
import { FlagStage } from './FlagStage'
import { International } from './Names'

type Side = 'flags' | 'capitals'

interface Props {
  t: Strings
  lang: Lang
  region: Region
  side: Side
  onBack: () => void
}

/** Cards to turn over, without points or a clock. */
export function Study({ t, lang, region: first, side: firstSide, onBack }: Props) {
  const [region, setRegion] = useState(first)
  const [side, setSide] = useState<Side>(firstSide)
  const [mix, setMix] = useState(0)
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const openCountry = useCountryPage()
  // `mix` counts the times the cards were shuffled.
  const cards = useMemo(() => shuffle(countriesIn([region])), [region, mix])
  const country = cards[index]!

  function go(step: number) {
    setIndex((index + step + cards.length) % cards.length)
    setOpen(false)
  }
  function restart() {
    setIndex(0)
    setOpen(false)
  }

  useEffect(() => {
    function press(event: KeyboardEvent) {
      // Not while a dialog with its own keys is open.
      if (document.querySelector('.dialog')) return
      if (event.key === 'ArrowRight') go(1)
      else if (event.key === 'ArrowLeft') go(-1)
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  })

  return (
    <section className="panel narrow study">
      <h1>{t.study.title}</h1>
      <p className="intro">{t.study.text}</p>
      <div className="card">
        <p className="count">
          {index + 1}/{cards.length}
        </p>
        <FlagStage code={country.code} alt={open || side === 'capitals' ? country.name[lang] : t.flagAlt} />
        <div className="answer-side" aria-live="polite">
          {side === 'capitals' && (
            <h2>
              {country.name[lang]} <International name={country.name} lang={lang} />
            </h2>
          )}
          {open ? (
            <>
              {side === 'flags' && (
                <h2>
                  {country.name[lang]} <International name={country.name} lang={lang} />
                </h2>
              )}
              <p>
                {t.capitalIs}: <b>{country.capital[lang]}</b> <International name={country.capital} lang={lang} />
              </p>
              <p>{(side === 'flags' ? country.fact : country.capitalFact)[lang]}</p>
              <button type="button" className="ghost" onClick={() => openCountry(country.code)}>
                {t.country.more(country.name[lang])}
              </button>
            </>
          ) : (
            <button type="button" className="secondary large" onClick={() => setOpen(true)}>
              <Eye />
              {t.study.show}
            </button>
          )}
        </div>
      </div>
      <div className="card-buttons">
        <button type="button" className="secondary large" aria-label={t.study.previous} onClick={() => go(-1)}>
          <ChevronLeft />
        </button>
        <button type="button" className="primary large" onClick={() => go(1)}>
          {t.study.next}
          <ChevronRight />
        </button>
      </div>
      <div className="fields">
        <Choice<Side>
          label={t.study.what}
          value={side}
          options={[
            { value: 'flags', label: t.tabs.flags },
            { value: 'capitals', label: t.tabs.capitals },
          ]}
          onChange={(next) => {
            setSide(next)
            setOpen(false)
          }}
        />
        <Choice<Region>
          label={t.where}
          wrap
          value={region}
          options={REGIONS.map((value) => ({ value, label: t.region[value] }))}
          onChange={(next) => {
            setRegion(next)
            restart()
          }}
        />
      </div>
      <div className="actions">
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setMix(mix + 1)
            restart()
          }}
        >
          <Shuffle />
          {t.study.shuffle}
        </button>
        <button type="button" className="secondary" onClick={onBack}>
          {t.study.back}
        </button>
      </div>
    </section>
  )
}
