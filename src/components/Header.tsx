import { ChartColumn, Flag, Landmark, LayoutGrid, Moon, Sun, Users, type LucideIcon } from 'lucide-react'
import type { Lang } from '../data/countries'
import type { Strings } from '../i18n'
import type { Theme } from '../lib/theme'

export type Tab = 'flags' | 'capitals' | 'more' | 'rooms' | 'stats'
const TABS: [Tab, LucideIcon][] = [
  ['flags', Flag],
  ['capitals', Landmark],
  ['more', LayoutGrid],
  ['rooms', Users],
  ['stats', ChartColumn],
]

interface Props {
  t: Strings
  lang: Lang
  tab: Tab | null
  /** In a lobby, where the clock doesn't wait. */
  hideTabs: boolean
  theme: Theme
  onTheme: () => void
  onLang: (lang: Lang) => void
  onHome: () => void
  onTab: (tab: Tab) => void
}

const LANGS: { code: Lang; label: string; name: string }[] = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'sl', label: 'SL', name: 'Slovenščina' },
]

export function Header({ t, lang, tab, hideTabs, theme, onTheme, onLang, onHome, onTab }: Props) {
  return (
    <header className="header">
      <button type="button" className="wordmark" aria-label={t.toHome} onClick={onHome}>
        {t.title}
      </button>
      {!hideTabs && (
        <nav className="tabs">
          {TABS.map(([id, Icon]) => (
            <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => onTab(id)}>
              <Icon />
              {t.tabs[id]}
            </button>
          ))}
        </nav>
      )}
      <button
        type="button"
        className="icon-button theme"
        aria-label={theme === 'dark' ? t.light : t.dark}
        title={theme === 'dark' ? t.light : t.dark}
        onClick={onTheme}
      >
        {theme === 'dark' ? <Sun /> : <Moon />}
      </button>
      <div className="langs" role="group" aria-label={t.language}>
        {LANGS.map(({ code, label, name }) => (
          <button
            key={code}
            type="button"
            lang={code}
            title={name}
            aria-label={name}
            aria-pressed={lang === code}
            onClick={() => onLang(code)}
          >
            {label}
          </button>
        ))}
      </div>
    </header>
  )
}
