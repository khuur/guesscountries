import { useSyncExternalStore } from 'react'
import { loadOptions, saveOptions } from './storage'

/** What the player hears and feels. */
export interface Options {
  sound: boolean
  vibration: boolean
}

let options = loadOptions()
const listeners = new Set<() => void>()

export const currentOptions = (): Options => options

export function setOptions(part: Partial<Options>): void {
  options = { ...options, ...part }
  saveOptions(options)
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useOptions = (): Options => useSyncExternalStore(subscribe, currentOptions)
