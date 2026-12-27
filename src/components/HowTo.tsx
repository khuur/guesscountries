import { Eye, Gift, Keyboard, Lightbulb, LightbulbOff, Pointer, Star, Trophy, Users, type LucideIcon } from 'lucide-react'
import type { Strings } from '../i18n'
import type { Boost } from '../lib/game'
import { limitsOf, type Setup } from '../lib/setup'
import { RULE_ICONS } from './Icon'

function taskOf(t: Strings, { quiz, answer }: Setup): string {
  if (quiz === 'lookalikes') return t.howTo.task.flags[answer]
  return quiz === 'flags' || quiz === 'capitals' ? t.howTo.task[quiz][answer] : t.howTo.tasks[quiz]
}

/** What to do in the chosen game, in a few lines. */
export function HowTo({ t, setup, boost }: { t: Strings; setup: Setup; boost?: Boost | null }) {
  const { quiz, answer, rules } = setup
  const { seconds, tries, hints, teams } = limitsOf(setup)
  const friends = rules === 'versus'
  const tapping = quiz === 'pick' || quiz === 'bigger'
  const typing = !tapping && answer === 'type'
  // Naming neighbours and picking flags have their own few hints.
  const options = typing && quiz !== 'neighbours'
  const lines: [LucideIcon, string | false][] = [
    [Eye, taskOf(t, setup)],
    [Keyboard, typing && t.howTo.spelling],
    [Pointer, tapping && t.howTo.oneTap],
    [
      RULE_ICONS[rules],
      friends ? t.howTo.versus(seconds, tapping ? 1 : tries) : !(tapping && rules === 'classic') && t.howTo.rules[rules],
    ],
    [Users, friends && teams && t.howTo.teams],
    [Star, quiz === 'neighbours' ? t.howTo.neighbourPoints : friends ? t.howTo.speed : t.howTo.points],
    [Gift, friends && !!boost && t.howTo.boost[boost]],
    friends && !hints
      ? [LightbulbOff, t.howTo.noHints]
      : [Lightbulb, quiz !== 'bigger' && (options ? t.howTo.hintsTyping : t.howTo.hints)],
    [Trophy, friends && !teams && t.howTo.win],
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
