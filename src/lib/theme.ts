import { useEffect, useLayoutEffect, useState } from 'react'
import { loadTheme, saveTheme } from './storage'

export type Theme = 'light' | 'dark'
export type ThemeChoice = 'system' | Theme

const system = () => matchMedia('(prefers-color-scheme: dark)')

export interface ThemeState {
  /** What is on the screen. */
  theme: Theme
  choice: ThemeChoice
  choose: (choice: ThemeChoice) => void
}

/** Light or dark, or whatever the device has at the moment. */
export function useTheme(): ThemeState {
  const [choice, setChoice] = useState(loadTheme)
  const [dark, setDark] = useState(() => system().matches)
  useEffect(() => {
    const query = system()
    const update = () => setDark(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return {
    theme: choice !== 'system' ? choice : dark ? 'dark' : 'light',
    choice,
    choose: (next) => {
      setChoice(next)
      saveTheme(next)
    },
  }
}

/** The section decides which pattern is on the dark bands, see styles.css. The bar of the phone gets their colour. */
export function useSection(section: string, theme: Theme): void {
  useLayoutEffect(() => {
    const { dataset } = document.documentElement
    dataset.section = section
    dataset.theme = theme
    const colour = getComputedStyle(document.documentElement).getPropertyValue('--band').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour)
  }, [section, theme])
}
