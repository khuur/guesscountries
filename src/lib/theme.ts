import { useEffect, useLayoutEffect, useState } from 'react'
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
  return [
    theme,
    () => {
      const next = theme === 'dark' ? 'light' : 'dark'
      setChosen(next)
      saveTheme(next)
    },
  ]
}

/** Every section of the site has its own colour, see the top of styles.css. The bar of the phone gets it too. */
export function useSectionColour(section: string, theme: Theme): void {
  useLayoutEffect(() => {
    const { dataset } = document.documentElement
    dataset.section = section
    dataset.theme = theme
    const colour = getComputedStyle(document.documentElement).getPropertyValue('--band').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour)
  }, [section, theme])
}
