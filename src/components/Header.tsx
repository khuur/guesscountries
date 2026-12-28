import { ChartNoAxesColumn, Flag, Landmark, LayoutGrid, Users, type LucideIcon } from 'lucide-react'
import logo from '../assets/logo-dark.svg'
import type { Lang } from '../data/countries'
import type { Strings } from '../i18n'
import type { ThemeState } from '../lib/theme'
import { Language } from './Language'
import { Settings } from './Settings'

export type Tab = 'flags' | 'capitals' | 'more' | 'rooms' | 'stats'
const TABS: [Tab, LucideIcon][] = [
  ['flags', Flag],
  ['capitals', Landmark],
  ['more', LayoutGrid],
  ['rooms', Users],
  ['stats', ChartNoAxesColumn],
]

interface Props {
  t: Strings
  lang: Lang
  tab: Tab | null
  /** In a lobby, where the clock doesn't wait. */
  hideTabs: boolean
  appearance: ThemeState
  onLang: (lang: Lang) => void
  onHome: () => void
  onTab: (tab: Tab) => void
}

export function Header({ t, lang, tab, hideTabs, appearance, onLang, onHome, onTab }: Props) {
  return (
    <header className="header">
      <button type="button" className="wordmark" aria-label={t.toHome} onClick={onHome}>
        <img src={logo} alt="" width="149" height="38" draggable={false} />
      </button>
      {!hideTabs && (
        <nav className="tabs">
          {TABS.map(([id, Icon]) => (
            <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => onTab(id)}>
              <Icon />
              <span>{t.tabs[id]}</span>
            </button>
          ))}
        </nav>
      )}
      <Settings t={t} lang={lang} appearance={appearance} inRoom={hideTabs} />
      <Language t={t} lang={lang} onLang={onLang} />
    </header>
  )
}
