import { useEffect, useState } from 'react'

const EVERY_MS = 5 * 60_000
/** Coming back to the page checks again, but not on every switch between two apps. */
const PAUSE_MS = 60_000

// The name of the script has a hash of its content, so a new version has a new name.
const scriptIn = (page: ParentNode) => page.querySelector('script[type="module"][src]')?.getAttribute('src') ?? null
const current = scriptIn(document)

function readVersion(): { built: Date; commit: string } | null {
  const [time, commit] = document.querySelector('meta[name="version"]')?.getAttribute('content')?.split(' ') ?? []
  const built = new Date(time ?? '')
  return commit && !Number.isNaN(built.getTime()) ? { built, commit } : null
}
/** The version that is open here, which can be older than the one online. Null on the development server. */
export const version = readVersion()

async function isOld(): Promise<boolean> {
  try {
    const response = await fetch('/', { cache: 'no-store', signal: AbortSignal.timeout(10_000) })
    if (!response.ok) return false
    const newest = scriptIn(new DOMParser().parseFromString(await response.text(), 'text/html'))
    return newest !== null && newest !== current
  } catch {
    return false
  }
}

/** True once a newer version of the page is online. */
export function useNewVersion(): boolean {
  const [old, setOld] = useState(false)
  useEffect(() => {
    if (old) return
    let last = Date.now()
    async function check() {
      if (document.hidden || Date.now() - last < PAUSE_MS) return
      last = Date.now()
      if (await isOld()) setOld(true)
    }
    const id = setInterval(check, EVERY_MS)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [old])
  return old
}

/** A new version removes the old files. When a map can't be loaded for that reason, the new page has it. */
export function reloadWhenFilesAreGone(): void {
  addEventListener('vite:preloadError', (event) => {
    const key = 'guess-countries:reloaded'
    try {
      // Once a minute at most, so a page that stays broken doesn't reload for ever.
      if (Date.now() - Number(sessionStorage.getItem(key) ?? 0) < 60_000) return
      sessionStorage.setItem(key, String(Date.now()))
    } catch {
      return
    }
    event.preventDefault()
    location.reload()
  })
}
