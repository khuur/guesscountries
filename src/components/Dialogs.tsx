import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import type { Strings } from '../i18n'
import type { Setup } from '../lib/setup'
import { HowTo } from './HowTo'

/** `detail` says what happens, when the question alone does not. */
type Ask = (question: string, yes: string, detail?: string) => Promise<boolean>
const AskContext = createContext<Ask>(async () => false)

/** Asks before something that can't be undone. Resolves to false when the player changes their mind. */
export const useAsk = () => useContext(AskContext)

export function AskProvider({ t, children }: { t: Strings; children: ReactNode }) {
  const [asked, setAsked] = useState<{ question: string; yes: string; detail?: string } | null>(null)
  const [open, setOpen] = useState(false)
  const resolve = useRef<(answer: boolean) => void>(() => {})

  const ask = useCallback<Ask>((question, yes, detail) => {
    setAsked({ question, yes, detail })
    setOpen(true)
    return new Promise((done) => {
      resolve.current = done
    })
  }, [])

  function answer(value: boolean) {
    setOpen(false)
    resolve.current(value)
  }

  return (
    <AskContext value={ask}>
      {children}
      <Dialog.Root open={open} onOpenChange={() => answer(false)}>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content className="dialog" role="alertdialog" aria-describedby={undefined}>
            <Dialog.Title>{asked?.question}</Dialog.Title>
            {asked?.detail && <Dialog.Description className="ask-detail">{asked.detail}</Dialog.Description>}
            <div className="actions">
              <button type="button" className="primary" onClick={() => answer(true)}>
                {asked?.yes}
              </button>
              <button type="button" className="secondary" onClick={() => answer(false)}>
                {t.cancel}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </AskContext>
  )
}

interface HowToDialogProps {
  t: Strings
  setup: Setup
  open: boolean
  onClose: () => void
  /** Before the first game of its kind, the instructions lead straight into it. */
  onStart: () => void
}

export function HowToDialog({ t, setup, open, onClose, onStart }: HowToDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className="dialog"
          aria-describedby={undefined}
          // The game puts the cursor into the answer box, where it should stay.
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <Dialog.Title>{t.howTo.title}</Dialog.Title>
          <HowTo t={t} setup={setup} />
          <button type="button" className="primary large" onClick={onStart}>
            {setup.rules === 'versus' ? t.startVersus : t.howTo.go}
          </button>
          <Dialog.Close className="icon-button close" aria-label={t.close}>
            <X />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
