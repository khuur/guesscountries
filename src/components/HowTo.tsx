import { Eye, Keyboard, Lightbulb, Star, Trophy, type LucideIcon } from 'lucide-react'
import type { Strings } from '../i18n'
import type { Setup } from '../lib/setup'
import { RULE_ICONS } from './Icon'

/** What to do in the chosen game, in a few lines. */
export function HowTo({ t, setup }: { t: Strings; setup: Setup }) {
  const { quiz, answer, rules } = setup
  const friends = rules === 'versus'
  const lines: [LucideIcon, string | false][] = [
    [Eye, t.howTo.task[quiz][answer]],
    [Keyboard, answer === 'type' && t.howTo.spelling],
    [RULE_ICONS[rules], t.howTo.rules[rules]],
    [Star, friends ? t.howTo.speed : t.howTo.points],
    [Lightbulb, answer === 'type' ? t.howTo.hintsTyping : t.howTo.hints],
    [Trophy, friends && t.howTo.win],
  ]
  return (
    <ul className="how-to">
      {lines.map(
        ([Icon, line]) =>
          line && (
            <li key={line}>
              <Icon />
              {line}
            </li>
          ),
      )}
    </ul>
  )
}
