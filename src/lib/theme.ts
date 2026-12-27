import { useEffect, useState } from 'react'
import { loadTheme, saveTheme } from './storage'

export type Theme = 'light' | 'dark'

const system = () => matchMedia('(prefers-color-scheme: dark)')

/** Like the device, until the player chooses. */
export function useTheme(): [Theme, () => void] {
  const [chosen, setChosen] = useState<Theme | null>(loadTheme)
  const [dark, setDark] = useState(() => system().matches)
  useEffect(() => {
    const query = system()
    const update = () => setDark(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const theme: Theme = chosen ?? (dark ? 'dark' : 'light')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0a1c3a' : '#0b5aa8')
  }, [theme])

  return [
    theme,
    () => {
      const next = theme === 'dark' ? 'light' : 'dark'
      setChosen(next)
      saveTheme(next)
    },
  ]
}
