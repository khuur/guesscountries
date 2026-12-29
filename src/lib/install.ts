import { useSyncExternalStore } from 'react'

/** Chrome and Edge offer to install the page. Safari has it in a menu, and never says so. */
interface InstallEvent extends Event {
  prompt: () => Promise<unknown>
}

let offer: InstallEvent | null = null
const listeners = new Set<() => void>()
const change = (next: InstallEvent | null) => {
  offer = next
  for (const listener of listeners) listener()
}

/** The browser's offer comes early, before anything is on the screen. */
export function waitForInstall(): void {
  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    change(event as InstallEvent)
  })
  addEventListener('appinstalled', () => change(null))
}

export type InstallWay = 'button' | 'iphone' | 'menu'

const isInstalled = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || 'standalone' in navigator && navigator.standalone === true
// iPads say they are a Mac.
const isIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** How this browser puts the game on the home screen. Null when it is there already. */
export function useInstall(): { way: InstallWay | null; install: () => void } {
  const event = useSyncExternalStore(subscribe, () => offer)
  return {
    way: isInstalled() ? null : event ? 'button' : isIphone() ? 'iphone' : 'menu',
    install: () => {
      void offer?.prompt()
      // It works only once.
      change(null)
    },
  }
}
