import type { Strings } from '../i18n'
import { ANSWERS, CONTINENTS, hasRounds, isWorld, LENGTHS, QUIZZES, toggleRegion, type Answer, type Length, type Quiz, type Setup } from '../lib/setup'
import { Choice } from './Choice'

interface Props {
  t: Strings
  setup: Setup
  /** In a lobby there are no tabs to choose flags or capitals. */
  withQuiz?: boolean
  /** Left out for those who may only look. */
  onSetup?: (setup: Setup) => void
}

export function SetupFields({ t, setup, withQuiz, onSetup }: Props) {
  const { regions } = setup
  const world = isWorld(regions)
  return (
    <>
      {withQuiz && (
        <Choice<Quiz>
          label={t.game}
          value={setup.quiz}
          options={QUIZZES.map((value) => ({ value, label: t.tabs[value] }))}
          onChange={onSetup && ((quiz) => onSetup({ ...setup, quiz }))}
        />
      )}
      <div className="field">
        <h2>
          {t.where} {onSetup && <small>{t.whereHelp}</small>}
        </h2>
        <div className="chips" role="group" aria-label={t.where}>
          <button
            type="button"
            aria-pressed={world}
            disabled={!onSetup}
            onClick={() => onSetup?.({ ...setup, regions: CONTINENTS })}
          >
            {t.world}
          </button>
          {CONTINENTS.map((region) => (
            <button
              key={region}
              type="button"
              aria-pressed={!world && regions.includes(region)}
              disabled={!onSetup}
              onClick={() => onSetup?.({ ...setup, regions: toggleRegion(regions, region) })}
            >
              {t.region[region]}
            </button>
          ))}
        </div>
      </div>
      <Choice<Answer>
        label={t.how}
        value={setup.answer}
        options={ANSWERS.map((value) => ({ value, label: t.answer[value] }))}
        onChange={onSetup && ((answer) => onSetup({ ...setup, answer }))}
      />
      {hasRounds(setup.rules) && (
        <Choice<Length>
          label={t.length}
          value={setup.length}
          options={LENGTHS.map((value) => ({ value, label: value === 'all' ? t.all : String(value) }))}
          onChange={onSetup && ((length) => onSetup({ ...setup, length }))}
        />
      )}
    </>
  )
}
