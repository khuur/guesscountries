import { useState } from 'react'
import type { Lang } from '../data/countries'
import { formatNumber, type Strings } from '../i18n'
import { ANSWERS, canPin, hasRounds, LENGTHS, RULES, tidy, type Answer, type Length, type Setup } from '../lib/setup'
import { loadKnown, saveKnown } from '../lib/storage'
import { Choice } from './Choice'
import { HowToDialog } from './Dialogs'
import { TicketButton } from './Pixel'
import { RegionPicker } from './RegionPicker'

/** Games with friends start in the rooms, so here are only the games alone. */
const ALONE = RULES.filter((rules) => rules !== 'versus')

/** Typing, pinning and each of the other games are explained once, before the first start. */
export function useHowTo(t: Strings, setup: Setup, onStart: () => void) {
  const [open, setOpen] = useState(false)
  const help = canPin(setup.quiz) ? setup.answer : setup.quiz
  const start = () => (loadKnown().includes(help) ? onStart() : setOpen(true))
  const dialog = (
    <HowToDialog
      t={t}
      setup={setup}
      open={open}
      onClose={() => setOpen(false)}
      onStart={() => {
        saveKnown([...new Set([...loadKnown(), help])])
        setOpen(false)
        onStart()
      }}
    />
  )
  return { start, open: () => setOpen(true), dialog }
}

interface Props {
  t: Strings
  lang: Lang
  setup: Setup
  best: number | undefined
  onSetup: (setup: Setup) => void
  onStart: () => void
}

/** Where, how and how many, with the start. The same on the first page and on the page of the other games. */
export function GameOptions({ t, lang, setup, best, onSetup, onStart }: Props) {
  const howTo = useHowTo(t, setup, onStart)
  return (
    <div className="game-options">
      <RegionPicker t={t} setup={setup} onSetup={onSetup} />
      <div className="rules-row">
        <div className="field">
          <h2 id="rules-title">{t.howPlay}</h2>
          <div className="rules" role="group" aria-labelledby="rules-title">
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
        </div>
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
          <TicketButton className="large" onClick={howTo.start}>
            {t.start}
          </TicketButton>
        </div>
      </div>
      {howTo.dialog}
    </div>
  )
}
