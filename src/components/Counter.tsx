import NumberFlow from '@number-flow/react'
import type { Lang } from '../data/countries'
import { useOptions } from '../lib/options'

/** A number whose digits roll to the next value, unless the player wants no animations. */
export function Counter({ value, lang }: { value: number; lang: Lang }) {
  const { animations } = useOptions()
  return <NumberFlow value={value} locales={lang} animated={animations} respectMotionPreference={false} />
}
