import * as Menu from '@radix-ui/react-dropdown-menu'
import { Check } from 'lucide-react'
import { describeRegions, type Strings } from '../i18n'
import { isWorld, regionsFor, tidy, toggleRegion, wholeWorld, type Setup } from '../lib/setup'
import { PixelChevron } from './Pixel'

interface Props {
  t: Strings
  setup: Setup
  onSetup: (setup: Setup) => void
}

/** "Where" as one line that opens a list. Several continents can be ticked, so the list stays open after each one. */
export function RegionPicker({ t, setup, onSetup }: Props) {
  const { quiz, regions } = setup
  const world = isWorld(regions)
  const change = (next: Setup['regions']) => onSetup(tidy({ ...setup, regions: next }))
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="region px" aria-label={`${t.where}: ${describeRegions(t, regions)}`}>
        <span>{t.where}</span>
        <b>{describeRegions(t, regions)}</b>
        <PixelChevron />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="menu region-menu" align="end" sideOffset={8} collisionPadding={8}>
          <Menu.Label className="menu-label">{t.whereHelp}</Menu.Label>
          <Menu.CheckboxItem
            checked={world}
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={() => change(wholeWorld(regions))}
          >
            {t.world}
            <Menu.ItemIndicator asChild>
              <Check />
            </Menu.ItemIndicator>
          </Menu.CheckboxItem>
          <Menu.Separator className="menu-line" />
          {regionsFor(quiz).map((region) => (
            <Menu.CheckboxItem
              key={region}
              checked={(!world || region === 'territories') && regions.includes(region)}
              onSelect={(event) => event.preventDefault()}
              onCheckedChange={() => change(toggleRegion(regions, region))}
            >
              {t.region[region]}
              <Menu.ItemIndicator asChild>
                <Check />
              </Menu.ItemIndicator>
            </Menu.CheckboxItem>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
