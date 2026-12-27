import { Eye, Shuffle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Lang } from '../data/countries'
import type { Strings } from '../i18n'
import { MAX_CODE, MAX_NAME, MIN_CODE, normalizeCode, type RoomOptions } from '../lib/lobby'
import type { Setup } from '../lib/setup'
import { loadName, saveName } from '../lib/storage'
import type { Versus } from '../lib/useVersus'
import { randomCode } from '../lib/words'
import { RoomFields } from './RoomFields'

interface Props {
  t: Strings
  lang: Lang
  mode: 'host' | 'join'
  /** From an invitation link. */
  code: string
  setup: Setup
  versus: Versus
  onEntered: () => void
  onWatch: (code: string) => void
  onBack: () => void
}

export function LobbyForm({ t, lang, mode, code: invited, setup, versus, onEntered, onWatch, onBack }: Props) {
  const [name, setName] = useState(loadName)
  const [code, setCode] = useState(() => invited || (mode === 'host' ? randomCode(lang) : ''))
  /** Whether the player wrote the code. If not, another word will do as well. */
  const [chosen, setChosen] = useState(false)
  const [options, setOptions] = useState<RoomOptions>({ listed: true, spectators: true })
  const hosting = mode === 'host'

  async function submit(event: FormEvent) {
    event.preventDefault()
    saveName(name.trim())
    const player = name.trim() || t.versus.defaultName
    if (!hosting) {
      if ((await versus.join(code, player)) === null) onEntered()
      return
    }
    let word = code
    for (let tries = 0; tries < 5; tries++) {
      const error = await versus.create(word, player, setup, options)
      if (error === null) return onEntered()
      if (error !== 'taken' || chosen) return
      word = randomCode(lang, word)
      setCode(word)
    }
  }

  return (
    <section className="panel narrow lobby">
      <h1>{hosting ? t.versus.hostTitle : t.versus.joinTitle}</h1>
      <p>{hosting ? t.versus.hostText : t.versus.joinText}</p>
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
              setChosen(true)
              setCode(event.target.value)
            }}
          />
        </label>
        {hosting && (
          <>
            <p id="code-help" className="help">
              {t.versus.codeHelp}
            </p>
            <button
              type="button"
              className="ghost"
              onClick={() => {
                setChosen(false)
                setCode((old) => randomCode(lang, old))
              }}
            >
              <Shuffle />
              {t.versus.newCode}
            </button>
            <div className="fields">
              <RoomFields t={t} options={options} onOptions={setOptions} />
            </div>
          </>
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
          {!hosting && (
            <button
              type="button"
              className="secondary large"
              disabled={normalizeCode(code).length < MIN_CODE}
              onClick={() => onWatch(normalizeCode(code))}
            >
              <Eye />
              {t.rooms.watch}
            </button>
          )}
          <button
            type="button"
            className="secondary large"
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
