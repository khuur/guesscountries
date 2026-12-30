import * as Dialog from '@radix-ui/react-dialog'
import { Check, Copy, Download, Monitor, Moon, Settings2 as Gear, Sun, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Lang } from '../data/countries'
import type { Strings } from '../i18n'
import { useInstall } from '../lib/install'
import { celebrate } from '../lib/celebrate'
import { setOptions, useOptions, type TextSize } from '../lib/options'
import { canVibrate, feel, play } from '../lib/sound'
import type { ThemeChoice, ThemeState } from '../lib/theme'
import { bringHere, takeAway, type TransferError } from '../lib/transfer'
import { Choice } from './Choice'
import { Switch } from './Switch'
import { Version } from './Version'

interface Props {
  t: Strings
  lang: Lang
  appearance: ThemeState
  /** In a room the page can't be loaded again, so the statistics stay where they are. */
  inRoom: boolean
}

/** The button in the header with everything that is about this device. */
export function Settings({ t, lang, appearance, inRoom }: Props) {
  const { sound, vibration, animations, confetti, text } = useOptions()
  const { way, install } = useInstall()
  const s = t.settings
  return (
    <Dialog.Root>
      <Dialog.Trigger className="icon-button gear px" aria-label={s.title} title={s.title}>
        <Gear />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog settings" aria-describedby={undefined}>
          <Dialog.Title>{s.title}</Dialog.Title>
          <div className="fields">
            <Choice<ThemeChoice>
              label={s.look}
              value={appearance.choice}
              options={[
                { value: 'system', label: s.looks.system, icon: <Monitor /> },
                { value: 'light', label: s.looks.light, icon: <Sun /> },
                { value: 'dark', label: s.looks.dark, icon: <Moon /> },
              ]}
              onChange={appearance.choose}
            />
            <Choice<TextSize>
              label={s.text}
              value={text}
              options={[
                { value: 'normal', label: s.texts.normal },
                { value: 'small', label: s.texts.small },
                { value: 'smaller', label: s.texts.smaller },
              ]}
              onChange={(next) => setOptions({ text: next })}
            />
            {/* What is turned on shows itself at once. */}
            <div className="switches">
              <Switch
                label={s.sound}
                on={sound}
                onChange={(on) => {
                  setOptions({ sound: on })
                  play('right')
                }}
              />
              {canVibrate() && (
                <Switch
                  label={s.vibration}
                  on={vibration}
                  onChange={(on) => {
                    setOptions({ vibration: on })
                    feel('right')
                  }}
                />
              )}
              <Switch label={s.animations} on={animations} onChange={(on) => setOptions({ animations: on })} />
              <Switch
                label={s.confetti}
                on={confetti}
                onChange={(on) => {
                  setOptions({ confetti: on })
                  void celebrate()
                }}
              />
            </div>
            {way && (
              <div className="field">
                <h2>{s.install}</h2>
                <p className="help">
                  {s.installText} {way === 'iphone' ? s.installIphone : way === 'menu' ? s.installMenu : null}
                </p>
                {way === 'button' && (
                  <button type="button" className="secondary" onClick={install}>
                    <Download />
                    {s.installButton}
                  </button>
                )}
              </div>
            )}
            {!inRoom && <Transfer t={t} />}
          </div>
          <Version t={t} lang={lang} />
          <Dialog.Close className="icon-button close" aria-label={t.close}>
            <X />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** A code from one device, typed into the other. */
function Transfer({ t }: { t: Strings }) {
  const s = t.transfer
  const [mine, setMine] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<TransferError | null>(null)
  const [done, setDone] = useState(false)

  async function make() {
    setBusy(true)
    setError(null)
    const reply = await takeAway()
    setBusy(false)
    if ('code' in reply) setMine(reply.code)
    else setError(reply.error)
  }

  async function use(event: FormEvent) {
    event.preventDefault()
    if (!code.trim() || busy) return
    setBusy(true)
    const problem = await bringHere(code)
    setBusy(false)
    setError(problem)
    if (problem) return
    setDone(true)
    // The page reads everything again when it opens.
    setTimeout(() => location.reload(), 1200)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(mine!)
      setCopied(true)
    } catch {
      // The code is on the screen as well.
    }
  }

  return (
    <div className="field transfer">
      <h2>{s.title}</h2>
      <p className="help">{s.text}</p>
      {mine ? (
        <div className="ticket">
          <p className="big-code">{mine}</p>
          <p>{s.code}</p>
          <button type="button" className="secondary" onClick={copy}>
            {copied ? <Check /> : <Copy />}
            {copied ? s.copied : s.copy}
          </button>
        </div>
      ) : (
        <button type="button" className="secondary" disabled={busy} onClick={make}>
          {s.make}
        </button>
      )}
      <form onSubmit={use}>
        <label>
          {s.label}
          <input
            type="text"
            value={code}
            maxLength={12}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            onChange={(event) => setCode(event.target.value)}
          />
        </label>
        <button type="submit" className="secondary" disabled={busy || !code.trim()}>
          {s.use}
        </button>
      </form>
      {(error || done) && (
        <p className="notice" role="status">
          {done ? s.done : s.errors[error!]}
        </p>
      )}
    </div>
  )
}
