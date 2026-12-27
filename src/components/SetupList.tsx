import type { Strings } from '../i18n'
import { hasRounds, isWorld, type Setup } from '../lib/setup'

/** The settings of a game, only to look at. */
export function SetupList({ t, setup }: { t: Strings; setup: Setup }) {
  const { quiz, regions, answer, rules, length } = setup
  const rows: [string, string[]][] = [
    [t.game, [t.tabs[quiz]]],
    [t.where, isWorld(regions) ? [t.world] : regions.map((region) => t.region[region])],
    [t.how, [t.answer[answer]]],
  ]
  if (hasRounds(rules)) rows.push([t.length, [length === 'all' ? t.all : String(length)]])
  return (
    <dl className="settings" aria-live="polite">
      {rows.map(([label, values]) => (
        <div key={label}>
          <dt>{label}</dt>
          {values.map((value) => (
            <dd key={value}>{value}</dd>
          ))}
        </div>
      ))}
    </dl>
  )
}
