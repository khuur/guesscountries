import type { Strings } from '../i18n'
import type { Setup } from '../lib/setup'

/** What to do in the chosen game, in a few lines. */
export function HowTo({ t, setup }: { t: Strings; setup: Setup }) {
  const { quiz, answer, rules } = setup
  const friends = rules === 'versus'
  const lines = [
    t.howTo.task[quiz][answer],
    answer === 'type' && t.howTo.spelling,
    t.howTo.rules[rules],
    friends ? t.howTo.speed : t.howTo.points,
    t.howTo.hints,
    friends && t.howTo.win,
  ]
  return (
    <ul className="how-to">
      {lines.map((line) => line && <li key={line}>{line}</li>)}
    </ul>
  )
}
