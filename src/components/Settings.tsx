import * as Dialog from '@radix-ui/react-dialog'
import { Check, Copy, Download, Settings as Gear, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { Lang } from '../data/countries'
import type { Strings } from '../i18n'
import { useInstall } from '../lib/install'
import { setOptions, useOptions } from '../lib/options'
import { canVibrate, feel, play } from '../lib/sound'
import type { Theme } from '../lib/theme'
import { bringHere, takeAway, type TransferError } from '../lib/transfer'
import { Choice } from './Choice'
import { Version } from './Version'

interface Props {
  t: Strings
  lang: Lang
  theme: Theme
  onTheme: () => void
  /** In a room the page can't be loaded again, so the statistics stay where they are. */
  inRoom: boolean
}

/** The button in the header with everything that is about this device. */
export function Settings({ t, lang, theme, onTheme, inRoom }: Props) {
  const { sound, vibration } = useOptions()
  const { way, install } = useInstall()
  const s = t.settings
  const toggle = (label: string, on: boolean, change: (on: boolean) => void) => (
    <Choice
      label={label}
      value={on ? 'on' : 'off'}
      options={[
        { value: 'on', label: s.on },
        { value: 'off', label: s.off },
      ]}
      onChange={(value) => change(value === 'on')}
    />
  )
  return (
    <Dialog.Root>
      <Dialog.Trigger className="icon-button gear" aria-label={s.title} title={s.title}>
        <Gear />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="dialog settings" aria-describedby={undefined}>
          <Dialog.Title>{s.title}</Dialog.Title>
          <div className="fields">
            {toggle(s.sound, sound, (on) => {
              setOptions({ sound: on })
              play('right')
            })}
            {canVibrate() &&
              toggle(s.vibration, vibration, (on) => {
                setOptions({ vibration: on })
                feel('right')
              })}
            {toggle(s.dark, theme === 'dark', (on) => {
              if (on !== (theme === 'dark')) onTheme()
            })}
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
