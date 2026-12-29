import { Eye, Gift, Keyboard, Lightbulb, LightbulbOff, Medal, Pointer, Star, Swords, Trophy, Tv, Users, type LucideIcon } from 'lucide-react'
import type { Strings } from '../i18n'
import { usualSeconds, type Boost } from '../lib/game'
import { knockoutEvery } from '../lib/deck'
import { isTapping, isTogether, limitsOf, type Setup } from '../lib/setup'
import { RULE_ICONS } from './Icon'

function taskOf(t: Strings, { quiz, answer }: Setup): string {
  if (quiz === 'lookalikes') return t.howTo.task.flags[answer]
  return quiz === 'flags' || quiz === 'capitals' ? t.howTo.task[quiz][answer] : t.howTo.tasks[quiz]
}

/** What to do in the chosen game, in a few lines. */
interface Props {
  t: Strings
  setup: Setup
  boost?: Boost | null
  /** How many there are in the room. */
  players?: number
}

export function HowTo({ t, setup, boost, players = 2 }: Props) {
  const { quiz, answer, rules } = setup
  const { tries, hints, teams, style, cup, screen } = limitsOf(setup)
  const friends = rules === 'versus'
  const tapping = isTapping(quiz)
  const typing = !tapping && answer === 'type'
  // The others have their own few hints.
  const options = typing && !['neighbours', 'route', 'distance'].includes(quiz)
  const styleText = style === 'points' ? false : t.howTo.styles[style]
  const own = { neighbours: t.howTo.neighbourPoints, order: t.howTo.orderPoints, route: t.howTo.routePoints }[quiz as string]
  // Together nobody can go on to the next question before the others.
  const pace = isTogether(setup) ? t.howTo.together : t.howTo.versus
  const lines: [LucideIcon, string | false][] = [
    [Eye, taskOf(t, setup)],
    [Keyboard, typing && t.howTo.spelling],
    [Pointer, tapping && t.howTo.oneTap],
    [
      RULE_ICONS[rules],
      friends ? pace(usualSeconds(setup), quiz === 'distance' ? null : tapping ? 1 : tries) : !(tapping && rules === 'classic') && t.howTo.rules[rules],
    ],
    [Tv, friends && screen && t.howTo.screen],
    [Swords, friends && (typeof styleText === 'function' ? styleText(knockoutEvery(players)) : styleText)],
    [Medal, friends && cup > 0 && t.howTo.cup(cup)],
    [Users, friends && teams && t.howTo.teams],
    [Star, own ? own : friends ? t.howTo.speed : t.howTo.points],
    [Gift, friends && !!boost && t.howTo.boost[boost]],
    friends && !hints
      ? [LightbulbOff, t.howTo.noHints]
      : [Lightbulb, !['bigger', 'order'].includes(quiz) && (options ? t.howTo.hintsTyping : t.howTo.hints)],
    [Trophy, friends && !teams && style !== 'knockout' && t.howTo.win],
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
