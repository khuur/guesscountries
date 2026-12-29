import { Play, UserRound, Users, type LucideIcon } from 'lucide-react'
import type { Lang } from '../data/countries'
import type { Strings } from '../i18n'
import type { ThemeState } from '../lib/theme'
import { Language } from './Language'
import { Logo } from './Pixel'
import { Settings } from './Settings'

export type Tab = 'play' | 'rooms' | 'me'
const TABS: [Tab, LucideIcon][] = [
  ['play', Play],
  ['rooms', Users],
  ['me', UserRound],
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
        <Logo />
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
      <div className="corner">
        <Settings t={t} lang={lang} appearance={appearance} inRoom={hideTabs} />
        <Language t={t} lang={lang} onLang={onLang} />
      </div>
    </header>
  )
}
