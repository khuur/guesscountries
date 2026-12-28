import { ArrowRight, UserPlus, Users } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import type { Lang } from '../data/countries'
import { formatNumber, type Strings } from '../i18n'
import { newDeck } from '../lib/deck'
import { canPin, MORE_QUIZZES, regionKey, RULES, withQuiz, type Setup } from '../lib/setup'
import { loadKnown, saveKnown } from '../lib/storage'
import { HowToDialog } from './Dialogs'
import { QUIZ_ICONS, RULE_ICONS } from './Icon'
import { SetupFields } from './SetupFields'
import { Tick } from './Tick'
import { Hills, Wave } from './Wave'
import { Masts } from './WavingFlag'

interface Props {
  t: Strings
  lang: Lang
  setup: Setup
  best: number | undefined
  notice: string | null
  /** Under the "More games" tab the player also chooses what to guess. */
  chooseQuiz: boolean
  /** The daily challenge and the other ways to play. */
  children: ReactNode
  onSetup: (setup: Setup) => void
  onStart: () => void
  onRooms: () => void
}

export function Home({ t, lang, setup, best, notice, chooseQuiz, children, onSetup, onStart, onRooms }: Props) {
  // The flags change only when the chosen continents do.
  const flags = useMemo(() => newDeck(setup).slice(0, 3), [setup.quiz, regionKey(setup.regions)])
  const [helping, setHelping] = useState(false)
  const friends = setup.rules === 'versus'

  const help = canPin(setup.quiz) ? setup.answer : setup.quiz

  /** Typing, pinning and each of the other games are explained once. With friends the lobby shows the instructions anyway. */
  function start() {
    if (friends || loadKnown().includes(help)) onStart()
    else setHelping(true)
  }

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-inside">
          <div className="hero-text">
            <h1>{t.homeTitle[setup.quiz]}</h1>
            <button type="button" className="text-link" onClick={() => setHelping(true)}>
              {t.howTo.title}
            </button>
          </div>
          <Masts codes={flags} />
        </div>
        <Hills />
      </section>
      <Wave className="hill-last" />
      <section className="setup">
        <div className="modes">
          {notice && (
            <p className="notice" role="status">
              {notice}
            </p>
          )}
          {chooseQuiz && (
            <div className="field">
              {/* Only about the chosen one, so there is less to read. */}
              <h2>
                {t.chooseQuiz} <small>{t.quiz[setup.quiz].text}</small>
              </h2>
              <div className="rules quizzes" role="group" aria-label={t.chooseQuiz}>
                {MORE_QUIZZES.map((quiz) => {
                  const Icon = QUIZ_ICONS[quiz]
                  return (
                    <button
                      key={quiz}
                      type="button"
                      aria-pressed={setup.quiz === quiz}
                      onClick={() => onSetup(withQuiz(setup, quiz))}
                    >
                      <Icon />
                      <b>{t.quiz[quiz].name}</b>
                      <Tick on={setup.quiz === quiz} />
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          <div className="field">
            <h2>
              {t.game} <small>{t.rules[setup.rules].text}</small>
            </h2>
            <div className="rules" role="group" aria-label={t.game}>
              {RULES.map((rules) => {
                const Icon = RULE_ICONS[rules]
                return (
                  <button
                    key={rules}
                    type="button"
                    aria-pressed={setup.rules === rules}
                    onClick={() => onSetup({ ...setup, rules })}
                  >
                    <Icon />
                    <b>{t.rules[rules].name}</b>
                    <Tick on={setup.rules === rules} />
                  </button>
                )
              })}
            </div>
          </div>
        </div>
        <Wave className="to-choices" />
        <div className="choices">
          <div className="fields">
            <SetupFields t={t} setup={setup} onSetup={onSetup} />
          </div>
          <div className="go">
            {!friends && best !== undefined && (
              <p className="best">
                {t.best} <b>{formatNumber(best, lang)}</b>
              </p>
            )}
            <button type="button" className="primary large" onClick={start}>
              {friends && <UserPlus />}
              {friends ? t.startVersus : t.start}
              {!friends && <ArrowRight />}
            </button>
            {friends && (
              <button type="button" className="secondary large" onClick={onRooms}>
                <Users />
                {t.openRooms}
              </button>
            )}
          </div>
        </div>
      </section>
      <Wave className="to-foot" />
      {children}
      <HowToDialog
        t={t}
        setup={setup}
        open={helping}
        onClose={() => setHelping(false)}
        onStart={() => {
          saveKnown([...new Set([...loadKnown(), help])])
          setHelping(false)
          onStart()
        }}
      />
    </div>
  )
}
