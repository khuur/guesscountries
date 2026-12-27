import type { Strings } from '../i18n'
import { ANSWERS, hasRounds, LENGTHS, REGIONS, type Setup } from '../lib/setup'
import { Choice } from './Choice'

interface Props {
  t: Strings
  setup: Setup
  onSetup: (setup: Setup) => void
}

export function SetupFields({ t, setup, onSetup }: Props) {
  return (
    <>
      <Choice
        label={t.where}
        value={setup.region}
        options={REGIONS.map((value) => ({ value, label: t.region[value] }))}
        onChange={(region) => onSetup({ ...setup, region })}
      />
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
