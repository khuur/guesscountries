import type { Lang } from '../data/countries'
import type { Strings } from '../i18n'
import { version } from '../lib/version'

/** When this version of the page was put online, and the commit it was made from. For those who look for it. */
export function Version({ t, lang }: { t: Strings; lang: Lang }) {
  if (!version) return <p className="version">{t.version} dev</p>
  const date = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <p className="version">
      {t.version} {date.format(version.built)} · {version.commit}
    </p>
  )
}
