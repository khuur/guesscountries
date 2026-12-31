import { Eye, Shuffle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Lang } from '../data/countries'
import type { Strings } from '../i18n'
import { MAX_CODE, MAX_NAME, MIN_CODE, normalizeCode, type RoomOptions } from '../lib/lobby'
import type { Setup } from '../lib/setup'
import { loadName, saveName } from '../lib/storage'
import type { Versus } from '../lib/useVersus'
import { randomCode } from '../lib/words'
import { Globe, Hills, TicketButton } from './Pixel'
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
  const [chosen, setChosen] = useState(Boolean(invited))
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
      // A saved room that friends have already opened.
      if (error === 'taken' && invited && word === invited) {
        if ((await versus.join(word, player)) === null) onEntered()
        return
      }
      if (error !== 'taken' || chosen) return
      word = randomCode(lang, word)
      setCode(word)
    }
  }

  return (
    <section className={hosting ? 'panel narrow lobby hosting' : 'panel narrow lobby'}>
      <div className="form-sky">
        <Globe />
        <h1>{hosting ? t.versus.hostTitle : t.versus.joinTitle}</h1>
        <p className="intro">{hosting ? t.versus.hostText : t.versus.joinText}</p>
        <Hills className="form-hills" />
      </div>
      <form onSubmit={submit}>
        {/* On a big screen the room options stand beside the name and the code, so nothing needs scrolling. */}
        <div className="lobby-columns">
          <div className="lobby-who">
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
          </>
        )}
          </div>
          {hosting && (
            <div className="fields">
              <RoomFields t={t} options={options} onOptions={setOptions} />
            </div>
          )}
        </div>
        {versus.error && (
          <p className="notice" role="alert">
            {t.versus.errors[versus.error]}
          </p>
        )}
        <div className="actions">
          <TicketButton type="submit" disabled={versus.busy || normalizeCode(code).length < MIN_CODE}>
            {hosting ? t.versus.create : t.versus.join}
          </TicketButton>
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
