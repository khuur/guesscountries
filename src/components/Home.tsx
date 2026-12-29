import { useMemo, useState, type ReactNode } from 'react'
import type { Lang } from '../data/countries'
import { formatNumber, type Strings } from '../i18n'
import { newDeck } from '../lib/deck'
import {
  ANSWERS,
  canPin,
  hasRounds,
  LENGTHS,
  MORE_QUIZZES,
  regionKey,
  RULES,
  tidy,
  withQuiz,
  type Answer,
  type Length,
  type Quiz,
  type Setup,
} from '../lib/setup'
import { loadKnown, saveKnown } from '../lib/storage'
import { Choice } from './Choice'
import { HowToDialog } from './Dialogs'
import { QUIZ_ICONS } from './Icon'
import { Hills, PixelChevron, PixelMap, TicketButton } from './Pixel'
import { RegionPicker } from './RegionPicker'
import { WavingFlag } from './WavingFlag'

interface Props {
  t: Strings
  lang: Lang
  setup: Setup
  best: number | undefined
  notice: string | null
  /** The daily challenge, right under the hills. */
  children: ReactNode
  /** Which version is open, in the corner at the bottom. */
  version: ReactNode
  onSetup: (setup: Setup) => void
  onStart: () => void
}

/** Games with friends start in the rooms, so here are only the games alone. */
const ALONE = RULES.filter((rules) => rules !== 'versus')

export function Home({ t, lang, setup, best, notice, children, version, onSetup, onStart }: Props) {
  // The flags change only when the chosen continents do.
  const flags = useMemo(() => newDeck(setup).slice(0, 3), [setup.quiz, regionKey(setup.regions)])
  const [helping, setHelping] = useState(false)
  const help = canPin(setup.quiz) ? setup.answer : setup.quiz

  /** Typing, pinning and each of the other games are explained once. */
  function start() {
    if (loadKnown().includes(help)) onStart()
    else setHelping(true)
  }

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-art" aria-hidden="true">
          <PixelMap />
          <Masts codes={flags} />
        </div>
        <div className="hero-text">
          <h1>{t.homeTitle[setup.quiz]}</h1>
          <button type="button" className="text-link" onClick={() => setHelping(true)}>
            {t.howTo.title}
          </button>
        </div>
        <Hills />
      </section>
      <div className="home-body">
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {children}
        <QuizChips t={t} setup={setup} onSetup={onSetup} />
        <div className="rules-row">
          <div className="rules" role="group" aria-label={t.game}>
            {ALONE.map((rules) => (
              <button
                key={rules}
                type="button"
                className="px"
                aria-pressed={setup.rules === rules}
                title={t.rules[rules].text}
                onClick={() => onSetup({ ...setup, rules })}
              >
                {t.rules[rules].name}
              </button>
            ))}
          </div>
          <RegionPicker t={t} setup={setup} onSetup={onSetup} />
        </div>
        <div className="last-row">
          {canPin(setup.quiz) && (
            <Choice<Answer>
              label={t.how}
              wrap
              value={setup.answer}
              options={ANSWERS.map((value) => ({ value, label: t.answer[value] }))}
              onChange={(answer) => onSetup(tidy({ ...setup, answer }))}
            />
          )}
          {hasRounds(setup.rules) && (
            <Choice<Length>
              label={t.length}
              wrap
              value={setup.length}
              options={LENGTHS.map((value) => ({ value, label: value === 'all' ? t.all : String(value) }))}
              onChange={(length) => onSetup({ ...setup, length })}
            />
          )}
          <div className="go">
            {best !== undefined && (
              <p className="best">
                {t.best} <b>{formatNumber(best, lang)}</b>
              </p>
            )}
            <TicketButton className="large" onClick={start}>
              {t.start}
            </TicketButton>
          </div>
        </div>
        {version}
      </div>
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

/** Flags and capitals have a chip each. All the other games are behind the third one, which then carries the chosen name. */
function QuizChips({ t, setup, onSetup }: { t: Strings; setup: Setup; onSetup: (setup: Setup) => void }) {
  const more = MORE_QUIZZES.includes(setup.quiz)
  const [open, setOpen] = useState(false)
  const choose = (quiz: Quiz) => {
    onSetup(withQuiz(setup, quiz))
    setOpen(false)
  }
  return (
    <div className="quiz-pick">
      <div className="chips" role="group" aria-label={t.chooseQuiz}>
        {(['flags', 'capitals'] as const).map((quiz) => (
          <button key={quiz} type="button" aria-pressed={setup.quiz === quiz} onClick={() => choose(quiz)}>
            {t.quiz[quiz].name}
          </button>
        ))}
        <button
          type="button"
          className="more-games"
          aria-pressed={more}
          aria-expanded={open}
          aria-controls="more-games"
          onClick={() => setOpen(!open)}
        >
          {more ? t.quiz[setup.quiz].name : t.tabs.more}
          <PixelChevron />
        </button>
      </div>
      {open && (
        <ul id="more-games" className="game-list">
          {MORE_QUIZZES.map((quiz) => {
            const Icon = QUIZ_ICONS[quiz]
            return (
              <li key={quiz}>
                <button type="button" className="px" aria-pressed={setup.quiz === quiz} onClick={() => choose(quiz)}>
                  <Icon />
                  <b>{t.quiz[quiz].name}</b>
                  <span>{t.quiz[quiz].text}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** Up to three flags on their poles behind the hills, waving a little and bobbing in turn: the first is the big one in the middle. */
function Masts({ codes }: { codes: string[] }) {
  const places = ['main', 'left', 'right']
  return (
    <>
      {codes.slice(0, 3).map((code, i) => (
        <div key={places[i]} className={`mast ${places[i]}`}>
          <WavingFlag key={code} code={code} moving />
        </div>
      ))}
    </>
  )
}
