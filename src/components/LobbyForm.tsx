import { useState, type FormEvent } from 'react'
import type { Lang } from '../data/countries'
import { describeSetup, type Strings } from '../i18n'
import { MAX_CODE, MAX_NAME, MIN_CODE, normalizeCode } from '../lib/lobby'
import type { Setup } from '../lib/setup'
import { loadName, saveName } from '../lib/storage'
import type { Versus } from '../lib/useVersus'
import { randomCode } from '../lib/words'

interface Props {
  t: Strings
  lang: Lang
  mode: 'host' | 'join'
  /** From an invitation link. */
  code: string
  setup: Setup
  versus: Versus
  onMode: (mode: 'host' | 'join') => void
  onEntered: () => void
  onBack: () => void
}

export function LobbyForm({ t, lang, mode, code: invited, setup, versus, onMode, onEntered, onBack }: Props) {
  const [name, setName] = useState(loadName)
  const [code, setCode] = useState(() => invited || (mode === 'host' ? randomCode(lang) : ''))
  const hosting = mode === 'host'

  async function submit(event: FormEvent) {
    event.preventDefault()
    saveName(name.trim())
    const player = name.trim() || t.versus.defaultName
    const entered = hosting ? await versus.create(code, player, setup) : await versus.join(code, player)
    if (entered) onEntered()
  }

  return (
    <section className="panel lobby">
      <h1>{hosting ? t.versus.hostTitle : t.versus.joinTitle}</h1>
      <p>{hosting ? t.versus.hostText : t.versus.joinText}</p>
      {hosting && <p className="setup-line">{describeSetup(t, setup)}</p>}
      <form onSubmit={submit}>
        <label>
          {t.versus.name}
          <input
            type="text"
            value={name}
            maxLength={MAX_NAME}
            autoComplete="nickname"
            autoFocus={!name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          {t.versus.code}
          <input
            type="text"
            className="code"
            value={code}
            maxLength={MAX_CODE}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby={hosting ? 'code-help' : undefined}
            onChange={(event) => {
              versus.clearError()
              setCode(event.target.value)
            }}
          />
        </label>
        {hosting && (
          <p id="code-help" className="help">
            {t.versus.codeHelp}{' '}
            <button type="button" className="quiet" onClick={() => setCode(randomCode(lang))}>
              {t.versus.newCode}
            </button>
          </p>
        )}
        {versus.error && (
          <p className="notice" role="alert">
            {t.versus.errors[versus.error]}
          </p>
        )}
        <div className="actions">
          <button
            type="submit"
            className="primary large"
            disabled={versus.busy || normalizeCode(code).length < MIN_CODE}
          >
            {hosting ? t.versus.create : t.versus.join}
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() => {
              versus.clearError()
              onMode(hosting ? 'join' : 'host')
            }}
          >
            {hosting ? t.versus.toJoin : t.versus.toHost}
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() => {
              versus.clearError()
              onBack()
            }}
          >
            {t.versus.back}
          </button>
        </div>
      </form>
    </section>
  )
}
