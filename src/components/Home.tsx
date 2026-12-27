import { useState } from 'react'
import type { Lang } from '../data/countries'
import { formatNumber, type Strings } from '../i18n'
import { hasRounds, type Mode } from '../lib/game'
import { FlagStage } from './FlagStage'

export type RoundLength = 10 | 20 | 'all'
const LENGTHS: RoundLength[] = [10, 20, 'all']
const MODES: Mode[] = ['classic', 'map', 'time', 'survival']

interface Props {
  t: Strings
  lang: Lang
  codes: string[]
  best: (mode: Mode, length: RoundLength) => number | undefined
  onStart: (mode: Mode, length: RoundLength) => void
}

export function Home({ t, lang, codes, best, onStart }: Props) {
  const [teaser] = useState(() => codes[Math.floor(Math.random() * codes.length)]!)
  const [lengths, setLengths] = useState<Partial<Record<Mode, RoundLength>>>({})

  return (
    <>
      <FlagStage code={teaser} alt="" />
      <section className="panel">
        <h1>{t.homeTitle}</h1>
        <p className="intro">{t.homeIntro}</p>
        <p className="region">{t.region(codes.length)}</p>
        <ul className="modes">
          {MODES.map((mode) => {
            const length = lengths[mode] ?? 10
            const record = best(mode, length)
            return (
              <li key={mode} data-mode={mode}>
                <div>
                  <h2>{t.modes[mode].name}</h2>
                  <p>{t.modes[mode].text}</p>
                  {hasRounds(mode) && (
                    <div className="lengths" role="group" aria-label={`${t.modes[mode].name}: ${t.length}`}>
                      {LENGTHS.map((value) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={length === value}
                          onClick={() => setLengths({ ...lengths, [mode]: value })}
                        >
                          {value === 'all' ? t.all : value}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="mode-start">
                  {record !== undefined && (
                    <p className="record">
                      {t.best} <b>{formatNumber(record, lang)}</b>
                    </p>
                  )}
                  <button
                    type="button"
                    className="primary"
                    aria-label={`${t.start}: ${t.modes[mode].name}`}
                    onClick={() => onStart(mode, length)}
                  >
                    {t.start}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
