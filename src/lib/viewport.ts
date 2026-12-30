import { useSyncExternalStore } from 'react'

const listeners = new Set<() => void>()

/**
 * Keeps --view-height and --view-top equal to the part of the page above the phone's keyboard.
 * Android can resize the page by itself (see the viewport tag in index.html), iPhones only report it here.
 */
export function followViewport(): void {
  const view = window.visualViewport
  if (!view) return
  const { style, dataset } = document.documentElement
  const update = () => {
    // Zoomed in with two fingers: the size on the screen changed, not the room for the game.
    if (view.scale > 1.01) return
    style.setProperty('--view-height', `${view.height}px`)
    style.setProperty('--view-top', `${view.offsetTop}px`)
    // Little room, almost always because the keyboard is open: the flag moves next to the hints.
    const before = dataset.short
    dataset.short = view.height < 230 ? 'very' : view.height < 330 ? 'more' : view.height < 512 ? 'yes' : ''
    if (dataset.short !== before) for (const tell of listeners) tell()
  }
  view.addEventListener('resize', update)
  view.addEventListener('scroll', update)
  update()
}

const isShort = () => !!document.documentElement.dataset.short

/** Whether the keyboard, or a small window, leaves little room. */
export const useShortView = (): boolean =>
  useSyncExternalStore((tell) => {
    listeners.add(tell)
    return () => listeners.delete(tell)
  }, isShort)

/** A computer screen with room to spare, where the game looks like the trip in the design. */
const WIDE = '(min-width: 60rem) and (min-height: 34.01rem) and (pointer: fine)'

export const useWideView = (): boolean =>
  useSyncExternalStore(
    (tell) => {
      const query = window.matchMedia(WIDE)
      query.addEventListener('change', tell)
      return () => query.removeEventListener('change', tell)
    },
    () => window.matchMedia(WIDE).matches,
  )
