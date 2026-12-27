import { useMemo } from 'react'
import type { Lang } from '../data/countries'
import { formatNumber, type Strings } from '../i18n'
import { newDeck } from '../lib/deck'
import { regionKey, RULES, type Setup } from '../lib/setup'
import { FlagStage } from './FlagStage'
import { HowTo } from './HowTo'
import { SetupFields } from './SetupFields'

interface Props {
  t: Strings
  lang: Lang
  setup: Setup
  best: number | undefined
  /** Shows the instructions at once to somebody who hasn't played yet. */
  isNew: boolean
  notice: string | null
  onSetup: (setup: Setup) => void
  onStart: () => void
  onJoin: () => void
}

export function Home({ t, lang, setup, best, isNew, notice, onSetup, onStart, onJoin }: Props) {
  // The flag changes only when the chosen continents do.
  const example = useMemo(() => newDeck(setup)[0]!, [regionKey(setup.regions)])

  return (
    <>
      <FlagStage size="medium" code={example} alt="" />
      <section className="panel home">
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        <h1>{t.homeTitle[setup.quiz]}</h1>
        <details className="how-to-box" open={isNew}>
          <summary>{t.howTo.title}</summary>
          <HowTo t={t} setup={setup} />
        </details>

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
