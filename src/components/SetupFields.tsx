import type { Strings } from '../i18n'
import { ANSWERS, CONTINENTS, hasRounds, isWorld, LENGTHS, QUIZZES, toggleRegion, type Setup } from '../lib/setup'
import { Choice } from './Choice'

interface Props {
  t: Strings
  setup: Setup
  /** In a lobby there are no tabs to choose flags or capitals. */
  withQuiz?: boolean
  onSetup: (setup: Setup) => void
}

export function SetupFields({ t, setup, withQuiz, onSetup }: Props) {
  const { regions } = setup
  const world = isWorld(regions)
  return (
    <>
      {withQuiz && (
        <Choice
          label={t.game}
          value={setup.quiz}
          options={QUIZZES.map((value) => ({ value, label: t.tabs[value] }))}
          onChange={(quiz) => onSetup({ ...setup, quiz })}
        />
      )}
      <div className="choice">
        <span>
          {t.where} <small>{t.whereHelp}</small>
        </span>
        <div className="regions" role="group" aria-label={t.where}>
          <button type="button" aria-pressed={world} onClick={() => onSetup({ ...setup, regions: CONTINENTS })}>
            {t.world}
          </button>
          {CONTINENTS.map((region) => (
            <button
              key={region}
              type="button"
              aria-pressed={!world && regions.includes(region)}
              onClick={() => onSetup({ ...setup, regions: toggleRegion(regions, region) })}
            >
              {t.region[region]}
            </button>
          ))}
        </div>
      </div>
      <Choice
        label={t.how}
        value={setup.answer}
        options={ANSWERS.map((value) => ({ value, label: t.answer[value] }))}
        onChange={(answer) => onSetup({ ...setup, answer })}
      />
      {hasRounds(setup.rules) && (
        <Choice
          label={t.length}
          value={setup.length}
          options={LENGTHS.map((value) => ({ value, label: value === 'all' ? t.all : String(value) }))}
          onChange={(length) => onSetup({ ...setup, length })}
        />
      )}
    </>
  )
}
