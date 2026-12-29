import { useSyncExternalStore } from 'react'
import { loadOptions, saveOptions } from './storage'

/** What the player hears, feels and sees moving. */
export interface Options {
  sound: boolean
  vibration: boolean
  animations: boolean
  confetti: boolean
}

/** Everything is on, unless the device asks for less motion. What the player chooses here counts more. */
function defaults(): Options {
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  return { sound: true, vibration: true, animations: !calm, confetti: !calm }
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
  const update = () => document.documentElement.toggleAttribute('data-still', !options.animations)
  subscribe(update)
  update()
}
