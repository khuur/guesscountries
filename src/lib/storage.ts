import type { Lang } from '../data/countries'

const LANG_KEY = 'guess-countries:lang'
const BESTS_KEY = 'guess-countries:bests'

export type Bests = Record<string, number>

// Storage can be unavailable (private mode, blocked cookies). The game works without it.
function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Not saved, nothing else to do.
  }
}

export function loadLang(): Lang {
  const saved = read(LANG_KEY)
  if (saved === 'en' || saved === 'sl') return saved
  return navigator.language.toLowerCase().startsWith('sl') ? 'sl' : 'en'
}

export function saveLang(lang: Lang): void {
  write(LANG_KEY, lang)
}

export function loadBests(): Bests {
  try {
    const parsed: unknown = JSON.parse(read(BESTS_KEY) ?? '{}')
    return parsed && typeof parsed === 'object' ? (parsed as Bests) : {}
  } catch {
    return {}
  }
}

export function saveBests(bests: Bests): void {
  write(BESTS_KEY, JSON.stringify(bests))
}
