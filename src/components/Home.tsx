import { useState } from 'react'
import type { Lang } from '../data/countries'
import { formatNumber, type Strings } from '../i18n'
import { newDeck } from '../lib/deck'
import { RULES, type Setup } from '../lib/setup'
import { FlagStage } from './FlagStage'
import { SetupFields } from './SetupFields'

interface Props {
  t: Strings
  lang: Lang
  setup: Setup
  best: number | undefined
  notice: string | null
  onSetup: (setup: Setup) => void
  onStart: () => void
  onJoin: () => void
}

export function Home({ t, lang, setup, best, notice, onSetup, onStart, onJoin }: Props) {
  // One example for each region, so the flag changes only when the region does.
  const [examples] = useState(() => ({
    europe: newDeck({ ...setup, region: 'europe' })[0]!,
    asia: newDeck({ ...setup, region: 'asia' })[0]!,
    all: newDeck({ ...setup, region: 'all' })[0]!,
  }))

  return (
    <>
      <FlagStage size="medium" code={examples[setup.region]} alt="" />
      <section className="panel home">
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        <h1>{t.homeTitle[setup.quiz]}</h1>
        <p className="intro">{t.homeIntro}</p>

        <div className="rules" role="group" aria-label={t.game}>
          {RULES.map((rules) => (
            <button
              key={rules}
              type="button"
              data-rules={rules}
              aria-pressed={setup.rules === rules}
              onClick={() => onSetup({ ...setup, rules })}
            >
              <b>{t.rules[rules].name}</b>
              <span>{t.rules[rules].text}</span>
            </button>
          ))}
        </div>

        <SetupFields t={t} setup={setup} onSetup={onSetup} />

        <div className="go">
          <button type="button" className="primary large" onClick={onStart}>
            {setup.rules === 'versus' ? t.startVersus : t.start}
          </button>
          {setup.rules === 'versus' ? (
            <button type="button" className="secondary large" onClick={onJoin}>
              {t.haveCode}
            </button>
          ) : (
            best !== undefined && (
              <p>
                {t.best}: <b>{formatNumber(best, lang)}</b>
              </p>
            )
          )}
        </div>
      </section>
    </>
  )
}
