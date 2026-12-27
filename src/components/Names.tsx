import type { Country, Lang, Localized } from '../data/countries'
import type { Quiz } from '../lib/setup'

/** The international name in small letters. Nothing in English, or when both names are the same. */
export function International({ name, lang }: { name: Localized; lang: Lang }) {
  if (lang === 'en' || name.en === name[lang]) return null
  return (
    <small className="international" lang="en">
      {name.en}
    </small>
  )
}

/** The country a question was about, with its capital city if that was the question. */
export function Names({ country, quiz, lang }: { country: Country; quiz: Quiz; lang: Lang }) {
  const both = ({ name, capital }: Country, l: Lang) => (quiz === 'flags' ? name[l] : `${name[l]}: ${capital[l]}`)
  return (
    <>
      {both(country, lang)} <International name={{ en: both(country, 'en'), sl: both(country, 'sl') }} lang={lang} />
    </>
  )
}
