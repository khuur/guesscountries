import * as Menu from '@radix-ui/react-dropdown-menu'
import { Check, ChevronDown, Globe } from 'lucide-react'
import type { Lang } from '../data/countries'
import type { Strings } from '../i18n'

/** Each one in its own language, so everybody finds theirs. */
const LANGS: Record<Lang, string> = { en: 'English', sl: 'Slovenščina' }

interface Props {
  t: Strings
  lang: Lang
  onLang: (lang: Lang) => void
}

/** One button that opens the list of languages. */
export function Language({ t, lang, onLang }: Props) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="lang" aria-label={`${t.language}: ${LANGS[lang]}`} title={t.language}>
        <Globe />
        {lang.toUpperCase()}
        <ChevronDown />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="menu" align="end" sideOffset={6} collisionPadding={8}>
          <Menu.RadioGroup value={lang} onValueChange={(value) => onLang(value as Lang)}>
            {Object.entries(LANGS).map(([code, name]) => (
              <Menu.RadioItem key={code} value={code} lang={code}>
                {name}
                <Menu.ItemIndicator asChild>
                  <Check />
                </Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
