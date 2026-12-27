import { CircleHelp, Play, Trophy, UserPlus, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Lang } from '../data/countries'
import { formatNumber, type Strings } from '../i18n'
import { newDeck } from '../lib/deck'
import { regionKey, RULES, type Setup } from '../lib/setup'
import { loadKnown, saveKnown } from '../lib/storage'
import { HowToDialog } from './Dialogs'
import { FlagStage } from './FlagStage'
import { RULE_ICONS } from './Icon'
import { SetupFields } from './SetupFields'

interface Props {
  t: Strings
  lang: Lang
  setup: Setup
  best: number | undefined
  notice: string | null
  onSetup: (setup: Setup) => void
  onStart: () => void
  onRooms: () => void
}

export function Home({ t, lang, setup, best, notice, onSetup, onStart, onRooms }: Props) {
  // The flag changes only when the chosen continents do.
  const example = useMemo(() => newDeck(setup)[0]!, [regionKey(setup.regions)])
  const [helping, setHelping] = useState(false)
  const friends = setup.rules === 'versus'

  /** Typing and pinning are explained once each. With friends the lobby shows the instructions anyway. */
  function start() {
    if (friends || loadKnown().includes(setup.answer)) onStart()
    else setHelping(true)
  }

  return (
    <div className="home">
      <div className="hero">
        <div>
          <h1>{t.homeTitle[setup.quiz]}</h1>
          <button type="button" className="ghost" onClick={() => setHelping(true)}>
            <CircleHelp />
            {t.howTo.title}
          </button>
        </div>
        <FlagStage code={example} alt="" />
      </div>
      <section className="panel">
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        <div className="columns">
          <div className="field">
            <h2>{t.game}</h2>
            <div className="rules" role="group" aria-label={t.game}>
              {RULES.map((rules) => {
                const Icon = RULE_ICONS[rules]
                return (
                  <button
                    key={rules}
                    type="button"
                    data-rules={rules}
                    aria-pressed={setup.rules === rules}
                    onClick={() => onSetup({ ...setup, rules })}
                  >
                    <Icon />
                    <b>{t.rules[rules].name}</b>
                    <span>{t.rules[rules].text}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <div className="fields">
            <SetupFields t={t} setup={setup} onSetup={onSetup} />
          </div>
        </div>

        <div className="go">
          <button type="button" className="primary large" onClick={start}>
            {friends ? <UserPlus /> : <Play />}
            {friends ? t.startVersus : t.start}
          </button>
          {friends ? (
            <button type="button" className="secondary large" onClick={onRooms}>
              <Users />
              {t.openRooms}
            </button>
          ) : (
            best !== undefined && (
              <p className="best">
                <Trophy />
                {t.best} <b>{formatNumber(best, lang)}</b>
              </p>
            )
          )}
        </div>
      </section>
      <HowToDialog
        t={t}
        setup={setup}
        open={helping}
        onClose={() => setHelping(false)}
        onStart={() => {
          saveKnown([...new Set([...loadKnown(), setup.answer])])
          setHelping(false)
          onStart()
        }}
      />
    </div>
  )
}
