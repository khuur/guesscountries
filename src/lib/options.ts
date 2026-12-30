import { useSyncExternalStore } from 'react'
import { loadOptions, saveOptions, TEXT_SIZES, type TextSize } from './storage'

export { TEXT_SIZES, type TextSize }

/** What the player hears, feels and sees moving. */
export interface Options {
  sound: boolean
  vibration: boolean
  animations: boolean
  confetti: boolean
  /** How big the letters are, for those who want more on the screen. */
  text: TextSize
}

/** Everything is on, unless the device asks for less motion. What the player chooses here counts more. */
function defaults(): Options {
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  return { sound: true, vibration: true, animations: !calm, confetti: !calm, text: 'normal' }
}

let chosen = loadOptions()
let options: Options = { ...defaults(), ...chosen }
const listeners = new Set<() => void>()

export const currentOptions = (): Options => options

export function setOptions(part: Partial<Options>): void {
  chosen = { ...chosen, ...part }
  options = { ...options, ...part }
  saveOptions(chosen)
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useOptions = (): Options => useSyncExternalStore(subscribe, currentOptions)

/** Tells styles.css whether anything may move. */
export function followOptions(): void {
  const update = () => {
    const { documentElement: page } = document
    page.toggleAttribute('data-still', !options.animations)
    page.dataset.text = TEXT_SIZES.includes(options.text) ? options.text : 'normal'
  }
  subscribe(update)
  update()
}
