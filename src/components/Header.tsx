import type { Lang } from '../data/countries'
import type { Strings } from '../i18n'

export type Tab = 'flags' | 'capitals'

interface Props {
  t: Strings
  lang: Lang
  tab: Tab
  onLang: (lang: Lang) => void
  onTab: (tab: Tab) => void
}

const LANGS: { code: Lang; label: string; name: string }[] = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'sl', label: 'SL', name: 'Slovenščina' },
]

export function Header({ t, lang, tab, onLang, onTab }: Props) {
  return (
    <header className="header">
      <p className="wordmark">{t.title}</p>
      <nav className="tabs">
        {(['flags', 'capitals'] as const).map((id) => (
          <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => onTab(id)}>
            {t.tabs[id]}
          </button>
        ))}
      </nav>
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
