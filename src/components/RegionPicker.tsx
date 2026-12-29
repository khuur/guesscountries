import { type Strings } from '../i18n'
import { isWorld, regionsFor, tidy, toggleRegion, wholeWorld, type Setup } from '../lib/setup'

interface Props {
  t: Strings
  setup: Setup
  onSetup: (setup: Setup) => void
}

/** "Where" with every continent in sight. Several can be chosen at once. */
export function RegionPicker({ t, setup, onSetup }: Props) {
  const { quiz, regions } = setup
  const world = isWorld(regions)
  const change = (next: Setup['regions']) => onSetup(tidy({ ...setup, regions: next }))
  return (
    <div className="field">
      <h2 id="where-title">
        {t.where} <small>{t.whereHelp}</small>
      </h2>
      <div className="chips" role="group" aria-labelledby="where-title">
        <button type="button" aria-pressed={world} onClick={() => change(wholeWorld(regions))}>
          {t.world}
        </button>
        {regionsFor(quiz).map((region) => (
          <button
            key={region}
            type="button"
            aria-pressed={(!world || region === 'territories') && regions.includes(region)}
            onClick={() => change(toggleRegion(regions, region))}
          >
            {t.region[region]}
          </button>
        ))}
      </div>
    </div>
  )
}
