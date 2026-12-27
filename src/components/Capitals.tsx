import type { Strings } from '../i18n'

export function Capitals({ t, onFlags }: { t: Strings; onFlags: () => void }) {
  return (
    <section className="panel soon">
      <h1>{t.capitalsTitle}</h1>
      <p>{t.capitalsText}</p>
      <button type="button" className="primary" onClick={onFlags}>
        {t.toFlags}
      </button>
    </section>
  )
}
