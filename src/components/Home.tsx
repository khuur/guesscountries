import { CircleHelp, Play, Trophy, UserPlus, Users } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import type { Lang } from '../data/countries'
import { formatNumber, type Strings } from '../i18n'
import { newDeck } from '../lib/deck'
import { canPin, MORE_QUIZZES, regionKey, RULES, withQuiz, type Setup } from '../lib/setup'
import { loadKnown, saveKnown } from '../lib/storage'
import { HowToDialog } from './Dialogs'
import { FlagStage } from './FlagStage'
import { QUIZ_ICONS, RULE_ICONS } from './Icon'
import { SetupFields } from './SetupFields'
import { Version } from './Version'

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
  // The flag changes only when the chosen continents do.
  const example = useMemo(() => newDeck(setup)[0]!, [setup.quiz, regionKey(setup.regions)])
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
        {chooseQuiz && (
          <div className="field">
            <h2>{t.chooseQuiz}</h2>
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
                    <span>{t.quiz[quiz].text}</span>
                  </button>
                )
              })}
            </div>
          </div>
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
      {children}
      <Version t={t} lang={lang} />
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
