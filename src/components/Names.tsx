import { countryByCode, type Lang, type Localized } from '../data/countries'
import type { Question } from '../lib/question'

/** The international name in small letters. Nothing in English, or when both names are the same. */
export function International({ name, lang }: { name: Localized; lang: Lang }) {
  if (lang === 'en' || name.en === name[lang]) return null
  return (
    <small className="international" lang="en">
      {name.en}
    </small>
  )
}

/** What a question was about: the country, with its capital city or its rival if those were the question. */
export function Names({ question, lang }: { question: Question; lang: Lang }) {
  const { topic, country, options } = question
  const nameIn = (l: Lang) => {
    if (topic === 'bigger') return options.map((code) => countryByCode(code).name[l]).join(' : ')
    return topic === 'capitals' ? `${country.name[l]}: ${country.capital[l]}` : country.name[l]
  }
  return (
    <>
      {nameIn(lang)} <International name={{ en: nameIn('en'), sl: nameIn('sl') }} lang={lang} />
    </>
  )
}
