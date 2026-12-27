import type { Lang } from '../data/countries'
import type { Strings } from '../i18n'
import type { Quiz } from '../lib/setup'

export type Tab = Quiz | 'stats'
const TABS: Tab[] = ['flags', 'capitals', 'stats']

interface Props {
  t: Strings
  lang: Lang
  tab: Tab | null
  /** During 1 v 1, where the clock doesn't wait. */
  hideTabs: boolean
  onLang: (lang: Lang) => void
  onHome: () => void
  onTab: (tab: Tab) => void
}

const LANGS: { code: Lang; label: string; name: string }[] = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'sl', label: 'SL', name: 'Slovenščina' },
]

export function Header({ t, lang, tab, hideTabs, onLang, onHome, onTab }: Props) {
  return (
    <header className="header">
      <button type="button" className="wordmark" aria-label={t.toHome} onClick={onHome}>
        {t.title}
      </button>
      {!hideTabs && (
        <nav className="tabs">
          {TABS.map((id) => (
            <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => onTab(id)}>
              {t.tabs[id]}
            </button>
          ))}
        </nav>
      )}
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
